/**
 * Piper TTS - Text to Speech
 * 
 * Uses OHF-Voice/piper1-gpl for speech synthesis.
 * Target: 100-200ms latency
 */

import { spawn } from 'child_process';
import pino from 'pino';

const logger = pino({ level: 'info' });

export class TTSProcessor {
  private modelPath: string;
  private sampleRate: number;

  constructor(options?: { modelPath?: string; sampleRate?: number }) {
    this.modelPath = options?.modelPath || '/models/piper/en_US-amy-medium.onnx';
    this.sampleRate = options?.sampleRate || 22050;
  }

  async initialize(): Promise<void> {
    try {
      await this.testPiper();
      logger.info('Piper TTS initialized');
    } catch {
      logger.warn('Piper not found in PATH');
    }
  }

  private testPiper(): Promise<void> {
    return new Promise((resolve, reject) => {
      const proc = spawn('piper', ['--help']);
      proc.on('close', (code) => code === 0 ? resolve() : reject());
      proc.on('error', reject);
    });
  }

  async *synthesize(text: string): AsyncGenerator<Buffer> {
    // Split into sentences for faster first-byte
    const sentences = this.splitSentences(text);

    for (const sentence of sentences) {
      if (!sentence.trim()) continue;
      
      for await (const chunk of this.synthesizeSentence(sentence)) {
        yield chunk;
      }
    }
  }

  private async *synthesizeSentence(text: string): AsyncGenerator<Buffer> {
    const piper = spawn('piper', [
      '--model', this.modelPath,
      '--output-raw',
      '--sentence-silence', '0.2',
    ]);

    let errorOutput = '';

    piper.stderr.on('data', (data) => {
      errorOutput += data.toString();
    });

    piper.stdin.write(text);
    piper.stdin.end();

    for await (const chunk of piper.stdout) {
      yield chunk as Buffer;
    }

    await new Promise<void>((resolve, reject) => {
      piper.on('close', (code) => {
        if (code === 0) {
          resolve();
        } else {
          logger.error({ code, error: errorOutput }, 'Piper TTS failed');
          reject(new Error(`Piper exited with ${code}`));
        }
      });
    });
  }

  private splitSentences(text: string): string[] {
    // Split on sentence boundaries while keeping the punctuation
    return text
      .split(/(?<=[.!?])\s+/)
      .filter(s => s.trim().length > 0);
  }

  async synthesizeToBuffer(text: string): Promise<Buffer> {
    const chunks: Buffer[] = [];
    for await (const chunk of this.synthesize(text)) {
      chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  }
}
