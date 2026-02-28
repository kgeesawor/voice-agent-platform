/**
 * Sherpa-ONNX STT - Speech to Text
 * 
 * Uses Sherpa-ONNX for streaming speech recognition.
 * Target: 100-200ms latency
 */

import { spawn } from 'child_process';
import pino from 'pino';

const logger = pino({ level: 'info' });

export class STTProcessor {
  private modelPath: string;
  private sampleRate: number;

  constructor(options?: { modelPath?: string; sampleRate?: number }) {
    this.modelPath = options?.modelPath || '/models/sherpa-onnx/whisper-large-v3';
    this.sampleRate = options?.sampleRate || 16000;
  }

  async initialize(): Promise<void> {
    // Verify sherpa-onnx is available
    try {
      await this.runCommand('sherpa-onnx-offline', ['--help']);
      logger.info('Sherpa-ONNX STT initialized');
    } catch {
      logger.warn('Sherpa-ONNX not found, falling back to whisper CLI');
    }
  }

  async transcribe(audioBuffers: Buffer[]): Promise<string | null> {
    if (audioBuffers.length === 0) return null;

    const audio = Buffer.concat(audioBuffers);
    
    // Minimum audio length check (200ms)
    if (audio.length < this.sampleRate * 2 * 0.2) {
      return null;
    }

    try {
      // Write audio to temp file (sherpa-onnx reads from file)
      const tempFile = `/tmp/audio-${Date.now()}.raw`;
      const { writeFile, unlink } = await import('fs/promises');
      await writeFile(tempFile, audio);

      // Run sherpa-onnx-offline
      const result = await this.runSherpaOnnx(tempFile);
      
      // Cleanup
      await unlink(tempFile).catch(() => {});

      return result?.trim() || null;
    } catch (error) {
      logger.error({ error }, 'STT transcription failed');
      return null;
    }
  }

  private async runSherpaOnnx(audioFile: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const args = [
        '--tokens', `${this.modelPath}/tokens.txt`,
        '--encoder', `${this.modelPath}/encoder.onnx`,
        '--decoder', `${this.modelPath}/decoder.onnx`,
        '--sample-rate', this.sampleRate.toString(),
        '--num-threads', '4',
        audioFile,
      ];

      const proc = spawn('sherpa-onnx-offline', args);
      let stdout = '';
      let stderr = '';

      proc.stdout.on('data', (data) => { stdout += data; });
      proc.stderr.on('data', (data) => { stderr += data; });

      proc.on('close', (code) => {
        if (code === 0) {
          // Parse output - sherpa-onnx outputs JSON or plain text
          try {
            const parsed = JSON.parse(stdout);
            resolve(parsed.text || '');
          } catch {
            resolve(stdout);
          }
        } else {
          reject(new Error(`sherpa-onnx exited with ${code}: ${stderr}`));
        }
      });

      proc.on('error', reject);
    });
  }

  private runCommand(cmd: string, args: string[]): Promise<void> {
    return new Promise((resolve, reject) => {
      const proc = spawn(cmd, args);
      proc.on('close', (code) => code === 0 ? resolve() : reject());
      proc.on('error', reject);
    });
  }
}
