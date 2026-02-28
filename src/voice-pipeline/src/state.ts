/**
 * Conversation State Management
 */

export interface Message {
  role: 'system' | 'user' | 'assistant';
  content: string;
  timestamp: number;
}

export class ConversationState {
  readonly sessionId: string;
  readonly startedAt: number;
  
  messages: Message[] = [];
  audioBuffer: Buffer[] = [];
  
  isAgentSpeaking = false;
  lastUserSpeechAt: number | null = null;
  
  constructor(sessionId: string) {
    this.sessionId = sessionId;
    this.startedAt = Date.now();
    
    // System prompt
    this.messages.push({
      role: 'system',
      content: `You are a helpful voice assistant. Keep responses concise and conversational.
      
Guidelines:
- Respond in 1-2 sentences when possible
- Be natural and friendly
- If you don't understand, ask for clarification
- Never mention you're an AI unless asked`,
      timestamp: this.startedAt,
    });
  }

  addMessage(role: 'user' | 'assistant', content: string): void {
    this.messages.push({
      role,
      content,
      timestamp: Date.now(),
    });
    
    // Keep last 20 messages for context
    if (this.messages.length > 21) {
      this.messages = [this.messages[0], ...this.messages.slice(-20)];
    }
  }

  appendAudio(chunk: Buffer): void {
    this.audioBuffer.push(chunk);
    this.lastUserSpeechAt = Date.now();
  }

  clearAudioBuffer(): Buffer {
    const combined = Buffer.concat(this.audioBuffer);
    this.audioBuffer = [];
    return combined;
  }

  getAudioDuration(): number {
    const totalBytes = this.audioBuffer.reduce((acc, buf) => acc + buf.length, 0);
    // 16kHz, 16-bit mono = 32000 bytes/sec
    return totalBytes / 32000;
  }
}
