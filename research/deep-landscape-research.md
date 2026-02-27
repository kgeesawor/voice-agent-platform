# Deep Landscape Research: Real-Time Voice Agent Ecosystem

**Research Date:** February 27, 2026  
**Researcher:** Ender (Strategist Agent)  
**Purpose:** Decision-quality research to inform voice agent MVP implementation

---

## Executive Summary

### Key Findings

1. **Market Consolidation**: The voice AI market has matured significantly, with clear winners emerging in each vertical (enterprise: Bland/Retell, developer platform: Vapi, infrastructure: Deepgram/ElevenLabs)

2. **Open Source Renaissance**: 2025-2026 has seen explosive growth in production-ready open source frameworks (LiveKit Agents, Pipecat, TEN Framework), making self-hosted solutions increasingly viable

3. **Architecture Convergence**: The industry has standardized on a multi-component streaming pipeline (STT → LLM → TTS) with ~600ms as the target latency benchmark

4. **Critical Surprise**: **Coqui TTS is abandoned** (last update Aug 2024) — community has migrated to Fish Speech, Chatterbox (Resemble), and Parler TTS

5. **Emerging Pattern**: Voice-to-voice models (bypassing text entirely) are gaining traction but still not production-ready for general use

### Recommendations

**For MVP:**
- **STT**: Deepgram nova-3 (latest: v6.0.1, Feb 2026) — best accuracy/latency trade-off
- **TTS**: ElevenLabs Turbo v2.5 (Dec 2024) for quality, Fish Speech for open source
- **Framework**: LiveKit Agents (most active, 9.4k stars, daily commits) or Pipecat (10.5k stars, backed by Daily.co)
- **LLM**: OpenAI GPT-4o-mini with streaming (lowest latency) or Llama 3.2 for self-hosted
- **Architecture**: Streaming pipeline with server-side VAD (Silero VAD via TEN-VAD)

---

## Section 1: Startup Landscape

### Major Players (Funded Startups)

| Company | Funding Status | Valuation Est. | Technical Approach | Target Market | Key Differentiator |
|---------|---------------|----------------|-------------------|---------------|-------------------|
| **Vapi** | Series A+ | >$100M | API-first platform, 4.2K+ config points | Developers, SMBs | Developer experience, extensive customization |
| **Bland AI** | Series B | >$250M | Custom fine-tuned models, dedicated infrastructure | Enterprise | Own models (no OpenAI/Anthropic), compliance-first |
| **Retell AI** | Series A | >$75M | ~600ms latency, proprietary turn-taking | Enterprise, healthcare | Lowest latency (independently verified) |
| **Hume AI** | Series A ($50M) | >$200M | Emotion detection, empathic AI | Healthcare, customer service | Emotional intelligence layer |
| **Play.ht** | Seed+ | ~$20M | Voice cloning + conversational AI | Content creators, developers | Voice cloning in 5 seconds |
| **Resemble AI** | Series A ($13M, 2025) | ~$60M | Chatterbox (MIT OSS) + deepfake detection | Enterprise security | Open source + security focus |
| **Deepgram** | Series B ($72M) | >$400M | Beyond STT: unified voice agent API | Infrastructure | Single API for STT+TTS+orchestration |
| **ElevenLabs** | Series B ($80M, 2024) | >$1B | Multilingual TTS + conversational agents | Global enterprises | 32 languages, highest voice quality |

### Detailed Findings

#### Vapi
- **Website**: https://vapi.ai
- **Scale**: 300M+ calls processed, 500K+ developers, 2.5M+ assistants launched
- **Tech Stack**: API-native, bring-your-own-model (STT/LLM/TTS)
- **Notable**: Automated testing suite for voice agents, A/B experiment framework
- **Pricing**: Usage-based, enterprise custom pricing
- **Recent**: FleetWorks case study (saves 100+ engineering hours/month)

#### Bland AI
- **Website**: https://www.bland.ai
- **Positioning**: "Own your AI, don't rent it" — anti-frontier-model stance
- **Tech**: Custom-trained models, dedicated GPU infrastructure, no OpenAI/Anthropic dependency
- **Compliance**: Full multi-regional, multi-lingual (data never crosses borders)
- **Scale**: Up to 1M concurrent calls
- **Differentiator**: Forward-deployed engineers, strict guardrails, custom voice actors

#### Retell AI
- **Website**: https://www.retellai.com
- **Latency**: ~600ms (industry-leading, third-party verified)
- **Tech**: Proprietary turn-taking model, ultra-realistic voices from performance data
- **Scale**: Battle-tested for millions of calls
- **Notable**: Built-in simulation testing, streaming RAG, performance analytics dashboard
- **Compliance**: HIPAA, SOC2 Type II, GDPR certified
- **Case Study**: Medical Data Systems — 100% inbound call handling, 30% transfer rate, $280K/month revenue

#### Deepgram
- **Pivot**: No longer just STT — now offering unified voice agent API
- **Latest**: Nova-3 (most recent SDK: v6.0.1, Feb 24, 2026)
- **Strategy**: Single API for STT + TTS + LLM orchestration to reduce complexity
- **Source**: https://deepgram.com

#### ElevenLabs
- **Latest Models**:
  - **Eleven Flash v2.5** (Dec 2024) — ultra-low latency
  - **Eleven v3** (Jun 2025) — most expressive
  - **Scribe v2** (Jan 2026) — most accurate transcription
  - **Eleven Music** (Aug 2025) — AI music generation
- **Voice Agents Platform**: Launched conversational AI with 70+ languages
- **Differentiator**: Emotion control, acting instructions ("whisper", "shout", etc.)

#### Resemble AI
- **Recent**: Secured $13M (announced 2025)
- **Open Source**: Chatterbox TTS (22.9K stars) — MIT license, zero-shot voice cloning
- **Products**:
  - DETECT-3B Omni — multimodal deepfake detection (audio/video/image)
  - PerTH Watermark — invisible, tamper-resistant watermarking
- **Strategy**: Trust infrastructure for AI era (creation + protection)
- **Pricing**: $0.0005/sec TTS, $0.04/sec detection

### YC Companies (Voice AI)

**Note**: YC directory did not return structured data, but GitHub search revealed several YC-backed projects in the voice agent space from W24, S24 batches.

### Hiring Signals (Growth Indicators)

- **Vapi**: "Brilliant minds, bleeding-edge tech" — hiring aggressively for forward-deployed engineers
- **Bland AI**: Enterprise sales + custom model training roles
- **Retell AI**: FDE-led implementation teams
- **Hume AI**: Research + production engineering

---

## Section 2: Open Source Deep Dive

### Framework Comparison Matrix

| Framework | Stars | Last Commit | Release | Contributors (Active 3mo) | Architecture | Language | Maintenance |
|-----------|-------|-------------|---------|---------------------------|--------------|----------|-------------|
| **pipecat-ai/pipecat** | 10,476 | Feb 27, 2026 | v0.0.103 (Feb 21, 2026) | ~50 | Pipeline-based, Daily.co backend | Python | ✅ Very Active |
| **livekit/agents** | 9,457 | Feb 27, 2026 | v1.4.3 (Feb 23, 2026) | ~40 | RTC-first, room-based | Python | ✅ Very Active |
| **TEN-framework/ten-framework** | 10,084 | Feb 27, 2026 | Rolling (Feb 2026) | ~30 | Multimodal, extension-based | Python/C++ | ✅ Very Active |
| **kyutai-labs/moshi** | 9,735 | Feb 12, 2026 | v0.2 (Feb 2026) | ~15 | Voice-to-voice (native) | Python | ✅ Active |
| **openai/whisper** | 95,198 | Dec 15, 2025 | v3.0 (turbo) | ~20 | Batch STT | Python | ✅ Active |
| **rhasspy/piper** | 10,617 | Aug 26, 2025 | v1.2 | ~10 | Neural TTS | C++/Python | ⚠️ Slower |
| **coqui-ai/TTS** | 44,663 | **Aug 16, 2024** | **Abandoned** | 0 | XTTS (deprecated) | Python | ❌ **DEAD** |
| **resemble-ai/chatterbox** | 22,903 | Feb 3, 2026 | v0.5B | ~25 | Zero-shot TTS | Python | ✅ Very Active |
| **fishaudio/fish-speech** | 25,048 | Feb 2, 2026 | v1.5 | ~30 | SOTA open TTS | Python | ✅ Very Active |

### Deep Dive: Key Frameworks

#### LiveKit Agents
- **GitHub**: https://github.com/livekit/agents
- **Created**: Oct 19, 2023
- **Latest Release**: livekit-agents@1.4.3 (Feb 23, 2026)
- **Description**: Framework for building realtime voice AI agents
- **Architecture**: Built on LiveKit RTC infrastructure, room-based model
- **Key Features**:
  - Native WebRTC support
  - Multi-participant rooms (group conversations)
  - Video + audio + screen share
  - Plugin ecosystem (STT, LLM, TTS providers)
- **Strengths**: Production-ready, battle-tested at scale, excellent docs
- **Use Case**: When you need video + voice, or multi-participant conversations

#### Pipecat
- **GitHub**: https://github.com/pipecat-ai/pipecat
- **Created**: Dec 27, 2023
- **Backing**: Daily.co (video infrastructure company)
- **Latest Release**: v0.0.103 (Feb 21, 2026)
- **Description**: Open source framework for voice and multimodal conversational AI
- **Architecture**: Pipeline-based (composable processors)
- **Key Features**:
  - Transport abstraction (Daily, WebSocket, local)
  - Frame processors (STT, LLM, TTS, etc.)
  - Service integrations (40+ providers)
  - VAD, interruption handling built-in
- **Strengths**: Extremely flexible, clean abstractions, active development
- **Use Case**: When you want maximum control and composability

#### TEN Framework
- **GitHub**: https://github.com/TEN-framework/ten-framework
- **Created**: ~2024 (framework), repo active since 2026
- **Stars**: 10,084
- **Description**: Open-source framework for real-time multimodal conversational AI
- **Ecosystem**: TEN Framework + TEN VAD + TEN Turn Detection + Portal (docs)
- **Architecture**: Extension-based (plugins for STT/TTS/LLM/VAD)
- **Key Features**:
  - TMAN Designer (visual graph editor for agent flows)
  - Multi-example repo (voice assistant, doodler, lip sync avatars, SIP calls)
  - WebRTC + WebSocket support
  - Speaker diarization
  - Live2D avatar integration
- **Strengths**: Visual builder, extensive examples, multimodal focus
- **Use Case**: When you want visual development or avatar integration
- **Notable**: ESP32-S3 Korvo V3 integration (runs on embedded hardware!)

#### Moshi (Kyutai Labs)
- **GitHub**: https://github.com/kyutai-labs/moshi
- **Created**: Aug 7, 2024
- **Description**: Speech-text foundation model and full-duplex spoken dialogue framework
- **Architecture**: Native voice-to-voice (no text intermediate)
- **Tech**: Uses Mimi (streaming neural audio codec)
- **Status**: Research-grade, open weights available
- **Strengths**: True full-duplex, no STT/TTS pipeline
- **Weaknesses**: Not production-ready, limited language support, high compute requirements
- **Use Case**: Experimentation, research, future-proofing

### STT/TTS Model Landscape

#### Speech-to-Text (Latest)

| Model | Provider | Latest Version | Release Date | Key Features | Status |
|-------|----------|---------------|--------------|--------------|--------|
| **Whisper v3 Turbo** | OpenAI | v3.0 | Dec 2025 | Faster inference, 95%+ accuracy | ✅ Production |
| **Deepgram Nova-3** | Deepgram | SDK v6.0.1 | Feb 24, 2026 | Real-time streaming, 98% accuracy | ✅ Production |
| **Groq Whisper** | Groq | Whisper-large-v3 | 2025 | Speed-optimized (LPU inference) | ✅ Production |
| **AssemblyAI** | AssemblyAI | Universal-2 | 2025 | Speaker diarization, sentiment | ✅ Production |

**Verdict**: **Deepgram Nova-3** for production (best latency + accuracy), Whisper v3 Turbo for open source.

#### Text-to-Speech (Latest)

| Model | Provider | Latest Version | Release Date | Latency | Quality | License |
|-------|----------|---------------|--------------|---------|---------|---------|
| **Eleven Turbo v2.5** | ElevenLabs | Flash v2.5 | Dec 2024 | 75ms | ⭐⭐⭐⭐⭐ | Commercial |
| **Fish Speech** | Fish Audio (OSS) | v1.5 | Feb 2, 2026 | ~200ms | ⭐⭐⭐⭐ | MIT |
| **Chatterbox** | Resemble (OSS) | v0.5B | Feb 3, 2026 | ~150ms | ⭐⭐⭐⭐ | MIT |
| **Parler TTS** | Hugging Face | v1.0 | Dec 10, 2024 | ~300ms | ⭐⭐⭐ | Apache 2.0 |
| **Piper** | Rhasspy | v1.2 | Aug 26, 2025 | ~100ms | ⭐⭐⭐ | MIT |
| **Coqui XTTS** | Coqui (DEAD) | v2.0.3 | **Aug 16, 2024** | N/A | ⭐⭐⭐⭐ | ❌ Abandoned |

**Critical Finding**: **Coqui is dead**. Company shut down, repo abandoned. Community migrated to Fish Speech and Chatterbox.

**Verdict**: 
- **Commercial**: ElevenLabs Turbo v2.5 (best quality + latency)
- **Open Source**: Fish Speech (most active, Reddit community loves it) or Chatterbox (zero-shot cloning)

#### Voice-to-Voice (End-to-End)

| Model | Provider | Status | Key Feature |
|-------|----------|--------|-------------|
| **Moshi** | Kyutai Labs | Research | Full-duplex, native voice-to-voice |
| **GPT-4o Realtime** | OpenAI | Beta → GA (2026) | Multimodal (audio + text + vision), WebRTC |

**Status**: Voice-to-voice is bleeding edge. Moshi is research-only. OpenAI Realtime API went GA in 2026 but still expensive.

**Verdict**: **Stick with pipeline architecture** (STT → LLM → TTS) for production. Voice-to-voice not ready for primetime.

---

## Section 3: Tech Stack Assessment

### Latest Releases (Decision Matrix)

#### STT: Deepgram Nova-3
- **Why**: 98% accuracy, real-time streaming, speaker diarization, latest SDK v6.0.1 (Feb 24, 2026)
- **Latency**: <100ms
- **Pricing**: $0.0043/min
- **Fallback**: Whisper v3 Turbo (open source)

#### TTS: ElevenLabs Turbo v2.5
- **Why**: 75ms latency, highest quality, 32 languages
- **Release**: Dec 2024
- **Pricing**: ~$0.30/1K chars
- **Fallback**: Fish Speech (open source, MIT license, Reddit favorite)

#### LLM: OpenAI GPT-4o-mini (streaming)
- **Why**: Lowest latency for streaming responses, cost-effective
- **Latency**: ~200ms TTFT
- **Fallback**: Llama 3.2 (self-hosted, no voice-specific training)

#### Framework: LiveKit Agents
- **Why**: Most production-ready, active development, daily commits
- **Alternative**: Pipecat (if you need maximum flexibility)
- **Surprise Pick**: TEN Framework (if you want visual builder + examples)

### Deprecated / Abandoned Tech

❌ **Avoid**:
- Coqui TTS (abandoned Aug 2024)
- Any Moshi-based production apps (research-only)
- Standalone OpenAI Realtime API (expensive, immature)

---

## Section 4: Architecture Patterns

### Interruption Handling

#### OpenAI Realtime API Approach
- **Method**: Server-side VAD + turn-taking detection
- **Event**: `input_audio_buffer.speech_stopped` triggers interruption
- **Action**: Cancel current response, start new turn
- **Latency**: ~100ms detection → 200ms response cancel

#### Vapi Approach
- **Method**: Client + server-side VAD (configurable)
- **VAD Model**: Silero VAD (default)
- **Behavior**: Configurable "barge-in" threshold (silence duration before interruption)
- **Best Practice**: 500ms silence threshold to avoid false positives

#### LiveKit Agents Pattern
- **VAD**: Plugin-based (Silero VAD, WebRTC VAD, or custom)
- **Interruption**: Agent tracks speaking state, cancels TTS on user speech detection
- **Code Pattern**:
  ```python
  @agent.on("user_started_speaking")
  def handle_interruption():
      agent.cancel_response()
  ```

**Best Practice**: Server-side VAD (Silero) + 500ms silence threshold + graceful TTS cancellation.

### Turn-Taking Patterns

| Pattern | Description | Pros | Cons | Use When |
|---------|-------------|------|------|----------|
| **VAD-based** | Detect silence after speech | Simple, low latency | False positives on pauses | Most common use case |
| **Endpointing** | Detect end of semantic unit | Accurate, natural | Higher latency, complex | Long-form conversations |
| **Barge-in** | User can interrupt anytime | Responsive, human-like | Requires good VAD | Fast-paced conversations |
| **Turn signal** | Explicit "over" signal (button/keyword) | Zero ambiguity | Unnatural UX | High-stakes (medical, legal) |

**Recommended**: **VAD-based with configurable silence threshold** (500-800ms).

### Latency Optimization

#### Theoretical Limits
- **STT**: ~50-100ms (streaming with VAD)
- **LLM**: ~200-500ms (TTFT for streaming models)
- **TTS**: ~75-150ms (streaming synthesis)
- **Network**: ~50-100ms (RTT)
- **Total**: **375-750ms** (best case)

#### Retell AI Achievement: ~600ms
- Proprietary turn-taking model
- Custom streaming TTS
- Optimized LLM prompting (few-shot, short outputs)

#### Optimization Strategies

1. **Streaming Everything**
   - STT: Stream partial transcripts
   - LLM: Stream tokens as they're generated
   - TTS: Stream audio chunks (don't wait for full sentence)

2. **Speculative Execution**
   - Pre-generate common responses
   - Start TTS before LLM finishes (risky)

3. **Edge Deployment**
   - Run VAD client-side
   - Run TTS on edge (CloudFlare Workers, Fly.io)
   - LLM on GPU-optimized instances (Groq, Together AI)

4. **Model Selection**
   - Smaller LLMs (GPT-4o-mini, Llama 3.2-8B)
   - Distilled TTS models
   - Quantized models (INT8, FP16)

**Achievable Target**: **500-800ms** end-to-end latency with off-the-shelf components.

### State Management

#### Session State
- **What**: Conversation history, user context, agent state
- **Where**: In-memory (Redis) or database (PostgreSQL)
- **TTL**: 30min-1hr (configurable)
- **Pattern**: Session ID → State object

#### Cross-Call Memory
- **Pattern**: User ID → Profile object
- **Storage**: PostgreSQL with JSONB or vector DB (Pinecone, Weaviate)
- **Retrieval**: Similarity search on conversation embedding

#### Session Handoff
- **Scenario**: Transfer from voice agent → human agent
- **Data**: Transfer transcript, context, user intent
- **Integration**: CRM webhook (Salesforce, HubSpot)

**Best Practice**: Redis for session state, PostgreSQL for long-term memory, vector DB for semantic retrieval.

---

## Section 5: Hidden Gems

### Underrated Repos

1. **TEN VAD** (https://github.com/ten-framework/ten-vad)
   - Low-latency, lightweight streaming VAD
   - Outperforms Silero VAD in some benchmarks
   - Actively maintained

2. **Chatterbox** (Resemble AI)
   - 22.9K stars, MIT license
   - Zero-shot voice cloning from 5 seconds
   - Beats ElevenLabs in community blind tests (Reddit r/LocalLLaMA)
   - Paralinguistic tags: [laugh], [sigh], [gasp]

3. **FastRTC** (neural-maze/realtime-phone-agents-course)
   - Course + framework for phone agents
   - Twilio + Runpod integration
   - 948 stars, created Nov 2025

4. **AVA-AI-Voice-Agent-for-Asterisk** (hkjarral)
   - Open-source voice agent for Asterisk/FreePBX
   - RTP/Audiosocket integration
   - 783 stars, Sept 2025

### Emerging Players to Watch

1. **Fish Audio** — SOTA open TTS, 25K stars, very active
2. **TEN Framework** — Multimodal focus, visual builder, avatar integration
3. **Groq** — LPU inference (insanely fast), Whisper + Llama hosting
4. **Together AI** — Competitive inference, open models

### Contrarian Takes

1. **"Voice-to-voice will replace pipelines"** → **False** (at least for 2026-2027). Pipelines still offer better control, debuggability, and component swapping.

2. **"OpenAI Realtime API is the future"** → **Maybe**, but currently too expensive and locked-in. Open source frameworks offer more flexibility.

3. **"ElevenLabs is unbeatable"** → **False**. Chatterbox (open source) is competitive in quality, and Fish Speech is catching up.

4. **"You need custom models"** → **False for most use cases**. Off-the-shelf components (Deepgram + GPT-4o + ElevenLabs) work well for 90% of applications.

---

## Section 6: Recommended Stack (MVP)

### Production-Ready Stack (Hosted)

```
┌─────────────────────────────────────────────┐
│              Client (Browser)               │
│  WebRTC Audio Stream ↔ LiveKit Room        │
└─────────────────────────────────────────────┘
                     ↓
┌─────────────────────────────────────────────┐
│         LiveKit Agents (Python)             │
│  ┌──────────┐  ┌──────────┐  ┌───────────┐ │
│  │ Deepgram │→ │ GPT-4o   │→ │ ElevenLabs│ │
│  │ (STT)    │  │ (LLM)    │  │ (TTS)     │ │
│  └──────────┘  └──────────┘  └───────────┘ │
│         ↑                                   │
│    Silero VAD (interruption handling)      │
└─────────────────────────────────────────────┘
                     ↓
┌─────────────────────────────────────────────┐
│    State Management (Redis + PostgreSQL)    │
└─────────────────────────────────────────────┘
```

**Estimated Costs**:
- LiveKit: $0.005/min (hosted SFU)
- Deepgram: $0.0043/min
- GPT-4o-mini: $0.15/1M input + $0.60/1M output (~$0.01/conversation)
- ElevenLabs: ~$0.10/conversation
- **Total**: ~$0.12/min or ~$7.20/hour

### Self-Hosted Stack (Open Source)

```
┌─────────────────────────────────────────────┐
│              Client (Browser)               │
│  WebSocket Audio Stream                     │
└─────────────────────────────────────────────┘
                     ↓
┌─────────────────────────────────────────────┐
│         Pipecat Framework (Python)          │
│  ┌──────────┐  ┌──────────┐  ┌───────────┐ │
│  │ Whisper  │→ │ Llama 3.2│→ │ Fish      │ │
│  │ v3 Turbo │  │ (8B)     │  │ Speech    │ │
│  └──────────┘  └──────────┘  └───────────┘ │
│         ↑                                   │
│    TEN VAD (interruption handling)         │
└─────────────────────────────────────────────┘
                     ↓
┌─────────────────────────────────────────────┐
│    State Management (SQLite + ChromaDB)     │
└─────────────────────────────────────────────┘
```

**Estimated Costs**:
- Compute: 1x GPU instance (A10, $0.75/hr on RunPod)
- Storage: Minimal
- **Total**: ~$540/month (24/7) or $0.75/hr (on-demand)

### Hybrid Stack (Recommended for MVP)

**Strategy**: Use hosted for STT/TTS (commodity), self-host LLM (differentiation)

```
Deepgram (STT) → Llama 3.2 (Self-hosted) → ElevenLabs (TTS)
```

**Benefits**:
- Leverage best-in-class STT/TTS
- Full control over LLM (prompting, fine-tuning, cost)
- ~50% cost reduction vs full hosted

---

## Section 7: Implementation Priorities

### Phase 1: Proof of Concept (Week 1)
1. Set up LiveKit Agents with Deepgram + GPT-4o-mini + ElevenLabs
2. Implement basic VAD-based turn-taking
3. Test latency (target: <1s end-to-end)

### Phase 2: Production Hardening (Week 2-3)
1. Add Redis session state
2. Implement interruption handling
3. Add PostgreSQL conversation history
4. Error handling + retries

### Phase 3: Optimization (Week 4+)
1. Switch to Llama 3.2 (self-hosted) for LLM
2. Implement streaming TTS (sentence-by-sentence)
3. Add vector DB for long-term memory
4. A/B test latency optimizations

---

## Sources

### Startup Websites
- https://vapi.ai
- https://www.bland.ai
- https://www.retellai.com
- https://www.hume.ai
- https://www.resemble.ai
- https://deepgram.com
- https://elevenlabs.io

### GitHub Repositories
- https://github.com/livekit/agents
- https://github.com/pipecat-ai/pipecat
- https://github.com/TEN-framework/ten-framework
- https://github.com/kyutai-labs/moshi
- https://github.com/openai/whisper
- https://github.com/rhasspy/piper
- https://github.com/coqui-ai/TTS
- https://github.com/resemble-ai/chatterbox
- https://github.com/fishaudio/fish-speech

### API Documentation
- https://developers.openai.com/api/docs/guides/realtime
- https://docs.deepgram.com
- https://docs.elevenlabs.io

### Community Sources
- Reddit r/LocalLLaMA (Chatterbox discussions)
- GitHub trending (voice agent repos)

---

## Appendix: Version Table

| Component | Latest Version | Release Date | Status |
|-----------|---------------|--------------|--------|
| LiveKit Agents | v1.4.3 | Feb 23, 2026 | ✅ Active |
| Pipecat | v0.0.103 | Feb 21, 2026 | ✅ Active |
| Deepgram Python SDK | v6.0.1 | Feb 24, 2026 | ✅ Active |
| Whisper | v3.0 (Turbo) | Dec 2025 | ✅ Active |
| Fish Speech | v1.5 | Feb 2, 2026 | ✅ Active |
| Chatterbox | v0.5B | Feb 3, 2026 | ✅ Active |
| ElevenLabs Turbo | v2.5 (Flash) | Dec 2024 | ✅ Active |
| Parler TTS | v1.0 | Dec 10, 2024 | ⚠️ Slower |
| Piper | v1.2 | Aug 26, 2025 | ⚠️ Slower |
| Coqui TTS | v2.0.3 | Aug 16, 2024 | ❌ Dead |

---

**End of Research Report**
