/**
 * vLLM LLM Processor
 * 
 * Connects to vLLM server for streaming LLM inference.
 * Target: 200-500ms time to first token
 */

import pino from 'pino';
import type { Message } from '../state.js';

const logger = pino({ level: 'info' });

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export class LLMProcessor {
  private baseUrl: string;
  private model: string;
  private maxTokens: number;

  constructor(baseUrl: string, options?: { model?: string; maxTokens?: number }) {
    this.baseUrl = baseUrl;
    this.model = options?.model || 'meta-llama/Llama-3.2-3B-Instruct';
    this.maxTokens = options?.maxTokens || 150; // Keep responses short for voice
  }

  async generate(history: Message[], userMessage: string): Promise<string> {
    const messages: ChatMessage[] = history.map(m => ({
      role: m.role,
      content: m.content,
    }));

    messages.push({ role: 'user', content: userMessage });

    try {
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: this.model,
          messages,
          max_tokens: this.maxTokens,
          temperature: 0.7,
          stream: false, // For simplicity; enable streaming in production
        }),
      });

      if (!response.ok) {
        throw new Error(`vLLM error: ${response.status}`);
      }

      const data = await response.json() as {
        choices: Array<{ message: { content: string } }>;
      };

      return data.choices[0]?.message?.content || '';
    } catch (error) {
      logger.error({ error }, 'LLM generation failed');
      return "I'm sorry, I didn't catch that. Could you repeat?";
    }
  }

  async *generateStream(history: Message[], userMessage: string): AsyncGenerator<string> {
    const messages: ChatMessage[] = history.map(m => ({
      role: m.role,
      content: m.content,
    }));

    messages.push({ role: 'user', content: userMessage });

    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: this.model,
        messages,
        max_tokens: this.maxTokens,
        temperature: 0.7,
        stream: true,
      }),
    });

    if (!response.ok || !response.body) {
      throw new Error(`vLLM error: ${response.status}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value);
      const lines = chunk.split('\n').filter(line => line.startsWith('data: '));

      for (const line of lines) {
        const data = line.slice(6);
        if (data === '[DONE]') return;

        try {
          const parsed = JSON.parse(data);
          const content = parsed.choices?.[0]?.delta?.content;
          if (content) yield content;
        } catch {
          // Skip malformed chunks
        }
      }
    }
  }
}
