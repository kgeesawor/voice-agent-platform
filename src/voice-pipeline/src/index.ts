/**
 * Voice Pipeline - Main Entry Point
 * 
 * Streams audio through: VAD → STT → LLM → TTS
 * 
 * Stack:
 * - VAD: Silero VAD
 * - STT: Sherpa-ONNX
 * - LLM: Llama 3.2 3B via vLLM
 * - TTS: OHF-Voice/piper1-gpl
 */

import { createServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { createClient } from 'redis';
import pino from 'pino';
import { VADProcessor } from './vad/silero.js';
import { STTProcessor } from './stt/sherpa-onnx.js';
import { LLMProcessor } from './llm/vllm.js';
import { TTSProcessor } from './tts/piper.js';
import { ConversationState } from './state.js';

const logger = pino({ level: 'info' });

// Configuration
const config = {
  port: parseInt(process.env.VOICE_PIPELINE_PORT || '8001'),
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
  vllmUrl: process.env.VLLM_URL || 'http://localhost:8000/v1',
  sampleRate: 16000,
  channels: 1,
};

// Initialize processors
const vad = new VADProcessor();
const stt = new STTProcessor();
const llm = new LLMProcessor(config.vllmUrl);
const tts = new TTSProcessor();

// Redis client for events
const redis = createClient({ url: config.redisUrl });

// Active conversations
const conversations = new Map<string, ConversationState>();

async function handleAudioStream(ws: WebSocket, sessionId: string) {
  const state = new ConversationState(sessionId);
  conversations.set(sessionId, state);

  logger.info({ sessionId }, 'Audio stream started');

  ws.on('message', async (data: Buffer) => {
    try {
      // 1. VAD - Detect speech
      const vadResult = await vad.process(data);
      
      if (vadResult === 'speech_end') {
        // 2. STT - Transcribe accumulated audio
        const transcript = await stt.transcribe(state.audioBuffer);
        state.clearAudioBuffer();
        
        if (transcript) {
          logger.info({ sessionId, transcript }, 'User speech');
          
          // Publish transcript event
          await redis.xAdd('voice:transcripts', '*', {
            sessionId,
            transcript,
            timestamp: Date.now().toString(),
          });

          // 3. LLM - Generate response
          const response = await llm.generate(state.messages, transcript);
          state.addMessage('user', transcript);
          state.addMessage('assistant', response);
          
          logger.info({ sessionId, response }, 'Agent response');

          // 4. TTS - Synthesize and stream back
          for await (const audioChunk of tts.synthesize(response)) {
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(audioChunk);
            }
          }
        }
      } else if (vadResult === 'speech') {
        // Accumulate audio during speech
        state.appendAudio(data);
      }
    } catch (error) {
      logger.error({ sessionId, error }, 'Error processing audio');
    }
  });

  ws.on('close', () => {
    logger.info({ sessionId }, 'Audio stream closed');
    conversations.delete(sessionId);
  });
}

async function main() {
  // Connect to Redis
  await redis.connect();
  logger.info('Connected to Redis');

  // Initialize processors
  await vad.initialize();
  await stt.initialize();
  await tts.initialize();
  logger.info('Processors initialized');

  // Create HTTP server
  const server = createServer();
  
  // WebSocket server for audio streams
  const wss = new WebSocketServer({ server, path: '/audio' });

  wss.on('connection', (ws, req) => {
    const sessionId = req.url?.split('?sessionId=')[1] || crypto.randomUUID();
    handleAudioStream(ws, sessionId);
  });

  server.listen(config.port, () => {
    logger.info({ port: config.port }, 'Voice pipeline server started');
  });

  // Graceful shutdown
  process.on('SIGTERM', async () => {
    logger.info('Shutting down...');
    await redis.quit();
    server.close();
    process.exit(0);
  });
}

main().catch((error) => {
  logger.error(error, 'Failed to start voice pipeline');
  process.exit(1);
});
