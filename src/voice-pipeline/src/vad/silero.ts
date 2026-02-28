/**
 * Silero VAD - Voice Activity Detection
 * 
 * Detects speech start/end in audio stream.
 * Target: <20ms latency
 */

import { spawn, ChildProcess } from 'child_process';
import pino from 'pino';

const logger = pino({ level: 'info' });

export type VADResult = 'speech' | 'silence' | 'speech_end';

export class VADProcessor {
  private process: ChildProcess | null = null;
  private speechStarted = false;
  private silenceFrames = 0;
  
  // Silence threshold: ~300ms at 30fps
  private readonly SILENCE_THRESHOLD = 10;
  private readonly SPEECH_THRESHOLD = 0.5;

  async initialize(): Promise<void> {
    // In production, this would load Silero VAD model
    // For now, we'll use a simple energy-based detector
    logger.info('VAD processor initialized (energy-based fallback)');
  }

  async process(audioChunk: Buffer): Promise<VADResult> {
    // Calculate RMS energy of the audio chunk
    const energy = this.calculateEnergy(audioChunk);
    const isSpeech = energy > this.SPEECH_THRESHOLD;

    if (isSpeech) {
      this.silenceFrames = 0;
      
      if (!this.speechStarted) {
        this.speechStarted = true;
        logger.debug({ energy }, 'Speech started');
        return 'speech';
      }
      return 'speech';
    } else {
      this.silenceFrames++;
      
      if (this.speechStarted && this.silenceFrames > this.SILENCE_THRESHOLD) {
        this.speechStarted = false;
        this.silenceFrames = 0;
        logger.debug('Speech ended');
        return 'speech_end';
      }
      
      return 'silence';
    }
  }

  private calculateEnergy(buffer: Buffer): number {
    // Assume 16-bit PCM
    let sum = 0;
    for (let i = 0; i < buffer.length; i += 2) {
      const sample = buffer.readInt16LE(i);
      sum += sample * sample;
    }
    const rms = Math.sqrt(sum / (buffer.length / 2));
    // Normalize to 0-1 range
    return rms / 32768;
  }

  reset(): void {
    this.speechStarted = false;
    this.silenceFrames = 0;
  }
}
