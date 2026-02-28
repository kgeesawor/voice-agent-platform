# ADR-001: Voice Pipeline Architecture

**Status:** Accepted (Updated per Research Synthesis)  
**Date:** 2026-02-27  
**Author:** Jarvis (Architect)  
**Deciders:** Kushal, Chewie  
**Bead:** CL-mks

## Context

The Voice Agent Platform requires a real-time voice pipeline with:
- Sub-500ms end-to-end latency (STT → LLM → TTS)
- Streaming capabilities (no waiting for full utterance)
- Barge-in support (interruptible TTS)
- 100% open source constraint
- Scalability to 100+ concurrent calls

## Decision Drivers

1. **Latency:** Conversational voice requires <500ms response time
2. **Quality:** STT accuracy and TTS naturalness affect user experience
3. **Open Source:** No proprietary APIs (Deepgram, ElevenLabs, etc.)
4. **Hardware:** Cost-effective GPU utilization
5. **Streaming:** Real-time audio processing, not batch

## Options Considered

### STT (Speech-to-Text)

| Option | License | Latency | Quality | Hardware | Streaming |
|--------|---------|---------|---------|----------|-----------|
| **faster-whisper** | MIT | 300-500ms | Excellent | A10G/A100 | ✅ Yes |
| Whisper.cpp | MIT | 400-800ms | Excellent | CPU/GPU | ⚠️ Chunked |
| Vosk | Apache 2.0 | 100-200ms | Good | CPU | ✅ Yes |
| whisper-streaming | MIT | 200-400ms | Excellent | GPU | ✅ Yes |

### TTS (Text-to-Speech)

| Option | License | Latency | Quality | Hardware | Streaming |
|--------|---------|---------|---------|----------|-----------|
| **Piper** | MIT | 50-100ms | Good | CPU | ✅ Yes |
| StyleTTS2 | MIT | 100-200ms | Excellent | GPU | ⚠️ Limited |
| Coqui XTTS | CPML | 200-500ms | Excellent | GPU | ⚠️ Limited |
| Bark | MIT | 1-2s | Very Good | GPU | ❌ No |

### LLM Serving

| Option | License | Latency (TTFT) | Quality | Hardware |
|--------|---------|----------------|---------|----------|
| **Llama 3.1 8B** | Meta | 50-150ms | Good | 1x A10G |
| Llama 3.1 70B | Meta | 200-500ms | Excellent | 2x A100 |
| Mixtral 8x7B | Apache 2.0 | 100-300ms | Very Good | 2x A10G |
| Qwen2 7B | Apache 2.0 | 50-150ms | Good | 1x A10G |

### VAD (Voice Activity Detection)

| Option | License | Latency | Notes |
|--------|---------|---------|-------|
| **Silero VAD** | MIT | <50ms | Best accuracy, small model |
| WebRTC VAD | BSD | <10ms | Built into browsers |

## Decision

### MVP Stack (Phase 1) — UPDATED PER SYNTHESIS

```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│  Silero VAD │───▶│ Sherpa-ONNX │───▶│Llama 3.2 3B │───▶│ Piper1-GPL  │
│    (MIT)    │    │    (MIT)    │    │ via vLLM    │    │    (MIT)    │
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘
     <20ms            100-200ms          200-500ms          100-200ms
                                                    
                 Total: <1200ms end-to-end
```

**⚠️ CRITICAL UPDATES:**
- **Piper (rhasspy/piper) is ARCHIVED (Oct 2025)** — Use OHF-Voice/piper1-gpl instead
- **Coqui TTS is ABANDONED (Aug 2024)** — Do not use

**Rationale:**
1. **Sherpa-ONNX** — 10.5k ⭐, MIT, runs on CPU/Pi, streaming, 12 languages
2. **Silero VAD** — Industry-standard VAD, <20ms, enables true streaming
3. **Llama 3.2 3B via vLLM** — Smaller, faster TTFT (<500ms), fits on A10G
4. **OHF-Voice/piper1-gpl** — Active fork of archived Piper, MIT license

### Production Stack (Phase 2)

```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│  Silero VAD │───▶│faster-whisper│───▶│Llama 3.1 70B│───▶│  StyleTTS2  │
│    (MIT)    │    │    (MIT)    │    │ via vLLM    │    │    (MIT)    │
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘
     <50ms            300-500ms          200-500ms          100-200ms
                                                    
                 Total: 650-1250ms (acceptable for quality gain)
```

**Upgrade path:**
- StyleTTS2 for better voice quality (requires GPU)
- Llama 70B for complex negotiations (requires 2x A100)

## Hardware Requirements

### MVP (10-50 concurrent calls)
- 2x A10G (24GB each): 1 for STT, 1 for LLM
- 8 CPU cores for Piper TTS
- 32GB RAM for Redis/buffering

### Production (100+ concurrent calls)
- 4x A10G or 2x A100 for STT + LLM
- 2x A10G for StyleTTS2
- Redis cluster for session state

## Implementation Notes

### Streaming Pipeline Architecture

```python
async def voice_pipeline(audio_stream: AsyncIterator[bytes]) -> AsyncIterator[bytes]:
    # 1. VAD: Detect speech segments
    vad = SileroVAD()
    
    # 2. STT: Transcribe in chunks
    stt = FasterWhisperStreaming(model="large-v3")
    
    # 3. LLM: Generate response (streaming)
    llm = vLLMClient(model="meta-llama/Meta-Llama-3.1-8B-Instruct")
    
    # 4. TTS: Synthesize in chunks
    tts = PiperTTS(voice="en_US-amy-medium")
    
    async for audio_chunk in audio_stream:
        if vad.is_speech(audio_chunk):
            transcript = await stt.transcribe_chunk(audio_chunk)
            if transcript.is_final:
                async for llm_chunk in llm.stream(transcript.text):
                    async for audio_out in tts.synthesize_stream(llm_chunk):
                        yield audio_out
```

### Barge-In Support

```python
class BargeInHandler:
    """Interrupt TTS playback when user starts speaking."""
    
    def __init__(self, vad: SileroVAD):
        self.vad = vad
        self.tts_playing = False
        
    async def on_audio_input(self, chunk: bytes):
        if self.tts_playing and self.vad.is_speech(chunk):
            # User interrupted — stop TTS immediately
            await self.cancel_tts()
            return BargeInEvent(transcript_so_far=self.current_transcript)
```

## Consequences

### Positive
- Full open source compliance (MIT/Apache stack)
- Single GPU MVP is cost-effective (~$2/hr on cloud)
- Clear upgrade path to production quality
- Streaming throughout enables low perceived latency

### Negative
- Piper TTS quality is "good" not "excellent" (acceptable for MVP)
- Llama 8B may struggle with complex multi-step reasoning
- Self-hosted infra requires DevOps expertise

### Neutral
- Need monitoring for latency spikes
- Voice cloning requires XTTS (future enhancement)

## Related ADRs

- ADR-002: Telephony Infrastructure (pending)
- ADR-003: Agent Architecture (pending)

## References

- faster-whisper: https://github.com/SYSTRAN/faster-whisper
- Silero VAD: https://github.com/snakers4/silero-vad
- vLLM: https://github.com/vllm-project/vllm
- Piper: https://github.com/rhasspy/piper
- StyleTTS2: https://github.com/yl4579/StyleTTS2
