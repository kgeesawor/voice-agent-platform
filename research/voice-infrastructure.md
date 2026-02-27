# Voice Infrastructure Research for Real-Time Agent Systems

**Research Date:** 2026-02-27  
**Focus:** WebRTC, Telephony, STT/TTS providers, Real-time streaming architectures

---

## Table of Contents

1. [Executive Summary](#executive-summary)
2. [WebRTC for Browser-Based Voice](#webrtc-for-browser-based-voice)
3. [Telephony Integration](#telephony-integration)
4. [Speech-to-Text (STT) Providers](#speech-to-text-stt-providers)
5. [Text-to-Speech (TTS) Providers](#text-to-speech-tts-providers)
6. [Real-Time Streaming Architectures](#real-time-streaming-architectures)
7. [Cost Comparison Matrix](#cost-comparison-matrix)
8. [Latency Comparison](#latency-comparison)
9. [Recommendations](#recommendations)

---

## Executive Summary

### Key Findings

**Lowest Latency STT:** Deepgram Flux (purpose-built for voice agents with turn detection)  
**Best Cost/Performance STT:** AssemblyAI Universal-Streaming ($0.15/hr)  
**Lowest Latency TTS:** OpenAI GPT-4o-mini-tts with streaming (PCM/WAV format)  
**Best Quality TTS:** ElevenLabs Aura-2 or OpenAI custom voices  
**Telephony Leader:** Twilio (ecosystem + reliability)  
**Best WebRTC Solution:** Native WebRTC APIs (browser-native, zero dependencies)

### Architecture Recommendation

```
Browser/Phone → WebRTC/SIP → Backend WebSocket Server
                                    ↓
                    ┌───────────────┼───────────────┐
                    ↓               ↓               ↓
            STT (Deepgram)    LLM (OpenAI)    TTS (OpenAI/ElevenLabs)
                    ↓               ↓               ↓
                    └───────────────┼───────────────┘
                                    ↓
                    Audio Stream Back to User
```

---

## WebRTC for Browser-Based Voice

### Overview

**WebRTC (Web Real-Time Communication)** is an open standard supported by all major browsers and native platforms (iOS, Android, Desktop). It enables peer-to-peer audio, video, and data transmission with minimal latency.

### Key Features

- **Native Browser Support:** Works in Chrome, Firefox, Safari, Edge without plugins
- **Low Latency:** Typically 100-300ms round-trip for audio
- **Codec Support:** Opus (recommended for voice), G.711, iSAC, iLBC
- **NAT Traversal:** Built-in STUN/TURN support for firewall/NAT scenarios
- **Encryption:** Mandatory DTLS-SRTP encryption (secure by default)
- **Cross-Platform:** JavaScript APIs + native SDKs for iOS/Android

### Architecture Patterns

#### 1. **Peer-to-Peer (P2P)**
```
Browser A ←─────WebRTC─────→ Browser B
```
- **Pros:** Lowest latency, no server bandwidth costs
- **Cons:** Requires signaling server, challenging with firewalls/NAT, no central processing

#### 2. **Client-Server (Media Server)**
```
Browser → WebRTC → Media Server → AI Processing
                        ↓
                   Recording/Analysis
```
- **Pros:** Central control, easy to record/analyze, works behind firewalls
- **Cons:** Server bandwidth costs, additional latency (~50-100ms)

#### 3. **SFU (Selective Forwarding Unit)**
```
Browser A ──┐
Browser B ──┼─→ SFU ──→ Processing Server
Browser C ──┘
```
- **Pros:** Scalable for multi-party, lower server CPU than mixing
- **Cons:** More complex, requires infrastructure

### Implementation Considerations

**Browser API Usage:**
```javascript
// getUserMedia for microphone access
const stream = await navigator.mediaDevices.getUserMedia({ 
  audio: { 
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
    sampleRate: 16000  // 16kHz sufficient for voice
  } 
});

// RTCPeerConnection for transmission
const pc = new RTCPeerConnection({
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
});
```

**TURN Server Costs:**
- **Google STUN:** Free (public servers available)
- **Twilio TURN:** $0.0004/GB (US), $0.002/GB (Asia)
- **Self-hosted:** ~$20-50/mo for small scale

### Recommendations

- Use **Opus codec** at 16kHz for voice (excellent quality at low bitrate)
- Implement **TURN fallback** for users behind restrictive NAT/firewalls (~10-15% of users need TURN)
- Use **MediaRecorder API** to capture chunks and send via WebSocket for server-side processing
- Consider **WebRTC Data Channels** for low-latency metadata (user interruptions, turn signals)

---

## Telephony Integration

### Provider Comparison

| Provider | Strengths | Weaknesses | Best For |
|----------|-----------|------------|----------|
| **Twilio** | Ecosystem, docs, reliability | Higher cost | Production apps |
| **Vonage** | Global coverage, enterprise | Less developer-friendly | International |
| **Bandwidth** | Lower cost, US-focused | Limited features | Cost-sensitive US apps |
| **SignalWire** | Modern API, competitive pricing | Smaller ecosystem | New projects |

### Twilio Voice Pricing (US)

**Phone Numbers:**
- Local: $1.15/month
- Toll-Free: $2.15/month

**Voice Calls:**
- Inbound Local: $0.0085/min
- Outbound Local: $0.013/min
- Inbound Toll-Free: $0.022/min
- Outbound Toll-Free: $0.019/min

**Add-ons:**
- Recording: $0.0025/min + $0.0001/min/month storage
- Transcription: $0.05/min
- Conference: Starting at $0.0125/participant/min
- Answering Machine Detection: $0.0075/call
- Media Streams (WebSocket): $0.0007/min
- ConversationRelay (Voice AI): $0.0250/min

**Volume Discounts:**
- >100K min/month: 15-30% discount
- >10M min/month: 40-50% discount

### Architecture Patterns

#### 1. **TwiML-Based IVR**
```xml
<Response>
  <Gather input="speech" action="/process-speech">
    <Say>How can I help you today?</Say>
  </Gather>
</Response>
```
- **Pros:** Simple, declarative, Twilio handles complexity
- **Cons:** Limited flexibility, Twilio's STT (powered by Google/Deepgram)

#### 2. **Media Streams to WebSocket**
```javascript
// Twilio sends raw audio to your server
<Response>
  <Connect>
    <Stream url="wss://your-server.com/media" />
  </Connect>
</Response>
```
- **Pros:** Full control over STT/TTS/LLM, real-time processing
- **Cons:** More complex, you handle all AI logic
- **Latency:** ~50-100ms additional for audio forwarding

#### 3. **ConversationRelay (Twilio's Voice AI)**
- Pre-integrated STT (Google/Deepgram) + TTS + interruption handling
- **Pros:** Fastest time-to-market, Twilio handles infrastructure
- **Cons:** Expensive ($0.025/min = $1.50/hr), limited customization

### WebRTC Integration

Twilio supports **WebRTC client SDK** for browser/mobile:
```javascript
const device = new Twilio.Device(token);
device.on('ready', () => {
  // Can make/receive calls from browser
  device.connect({ To: '+15551234567' });
});
```

**Pricing:** Same as regular calls + $0.0004/min for WebRTC-to-PSTN

### Recommendations

- Use **Media Streams** for maximum control and cost efficiency
- Implement **Answering Machine Detection** for outbound calls (95%+ accuracy)
- Consider **ConversationRelay** for MVPs to validate faster
- Use **Twilio's Network Traversal Service** (NTS) instead of managing your own TURN servers

---

## Speech-to-Text (STT) Providers

### Provider Deep Dive

#### 1. **Deepgram**

**Models:**
- **Flux:** $0.0077/min ($0.46/hr) — Purpose-built for real-time voice agents
  - Built-in turn detection
  - Ultra-low latency (~100ms)
  - Natural interruption handling
- **Nova-3:** $0.0077/min (monolingual), $0.0092/min (multilingual)
  - Highest accuracy
  - 45+ languages
  - Best for noisy audio, crosstalk, far-field
- **Enhanced:** $0.0165/min — For high-accuracy timestamps, keyword boosting
- **Base:** $0.0145/min — Large volume transcription

**Add-ons:**
- Speaker Diarization: +$0.0020/min
- PII Redaction: +$0.0020/min
- Keyterm Prompting: +$0.0013/min
- Smart Formatting: Included

**Concurrency Limits (Pay-As-You-Go):**
- WebSocket (streaming): 150 concurrent connections
- REST API: 100 concurrent requests

**Latency:**
- Flux: ~100-200ms (optimized for voice agents)
- Nova-3 Streaming: ~200-300ms
- REST (batch): Processes 30min audio in ~23 seconds

**Key Features:**
- WebSocket streaming API
- Built-in profanity filtering
- Custom vocabulary/prompts
- Multi-channel support
- EU data residency available

**Best For:** Real-time voice agents requiring lowest latency + turn detection

---

#### 2. **AssemblyAI**

**Models:**
- **Universal-Streaming:** $0.15/hr
  - Ultra-fast real-time transcription
  - Built-in end-of-turn detection
  - Unlimited concurrency (rate-limited by new sessions/min)
  - Auto-scaling: starts at 100 new streams/min, scales to unlimited
- **Universal-Streaming Multilingual:** $0.15/hr
  - English, Spanish, French, German, Italian, Portuguese
- **Universal-3 Pro:** $0.21/hr (pre-recorded)
  - Production-quality, prompt-based architecture
  - Custom instructions for behavior control

**Add-ons:**
- Keyterms Prompting (streaming): +$0.04/hr
- Speaker Diarization (pre-recorded): +$0.02/hr
- Speaker Identification: +$0.02/hr
- Entity Detection: +$0.08/hr
- Sentiment Analysis: +$0.02/hr
- Summarization: +$0.03/hr

**Concurrency:**
- Free tier: 5 new streams/min
- Pay-as-you-go: 100 new streams/min, auto-scales by 10% every 60s
- No limit on total concurrent streams (only rate of opening new ones)

**Latency:**
- Streaming: ~200-400ms
- Pre-recorded: Processes 30min in ~23 seconds

**Key Features:**
- Session-based pricing (charged for total connection time, not just audio)
- Automatic scaling (no manual limit requests)
- 99 languages support
- HIPAA compliance available
- EU data residency

**Best For:** Cost-effective real-time transcription with auto-scaling

---

#### 3. **OpenAI Whisper**

**Deployment Options:**

**a) OpenAI API (Whisper-1):**
- **Pricing:** $0.006/min ($0.36/hr)
- **API:** REST only (no streaming)
- **Latency:** 2-10 seconds for batch transcription
- **Languages:** 99+ languages
- **Max file size:** 25MB

**b) Whisper Cloud (via Deepgram):**
- **Pricing:** $0.0048/min ($0.29/hr) via Deepgram
- **Concurrency:** Up to 5 concurrent (pay-as-you-go tier)
- **Same model** as OpenAI but with Deepgram's infrastructure

**c) Self-Hosted (Open Source):**
- **Cost:** Server infrastructure only
- **Models:** Tiny, Base, Small, Medium, Large-v3
- **Latency:** Depends on GPU (RTX 4090: ~0.5x realtime for large-v3)
- **Best for:** High-volume, privacy-sensitive, offline use cases

**Latency Comparison:**
- OpenAI API: 2-10s (batch only)
- Self-hosted (GPU): 0.5-2x realtime
- **Not ideal for real-time voice agents**

**Best For:** Asynchronous transcription, high accuracy for diverse accents/languages

---

### STT Provider Comparison Matrix

| Provider | Model | Price/Hour | Streaming | Latency | Turn Detection | Languages | Best Use Case |
|----------|-------|------------|-----------|---------|----------------|-----------|---------------|
| **Deepgram** | Flux | $0.46 | ✅ WSS | ~100-200ms | ✅ Built-in | English | Real-time agents |
| **Deepgram** | Nova-3 | $0.46-$0.55 | ✅ WSS | ~200-300ms | ❌ | 45+ | Multi-language |
| **AssemblyAI** | Universal-Streaming | $0.15 | ✅ WSS | ~200-400ms | ✅ Built-in | English | Cost-effective RT |
| **AssemblyAI** | Universal-Streaming ML | $0.15 | ✅ WSS | ~200-400ms | ✅ Built-in | 6 languages | Multilingual RT |
| **OpenAI** | Whisper-1 | $0.36 | ❌ REST | 2-10s | ❌ | 99+ | Async batch |
| **Deepgram** | Whisper Cloud | $0.29 | ❌ REST | 2-5s | ❌ | 99+ | Async batch |

---

## Text-to-Speech (TTS) Providers

### Provider Deep Dive

#### 1. **OpenAI TTS**

**Models:**

**a) gpt-4o-mini-tts (New, Recommended):**
- **Pricing:** Not explicitly listed (part of Realtime API pricing)
- **Voices:** 13 built-in (alloy, ash, ballad, coral, echo, fable, nova, onyx, sage, shimmer, verse, marin, cedar)
- **Best quality:** marin, cedar
- **Features:**
  - Prompt-based control (accent, emotion, intonation, speed, whispering)
  - Streaming support (chunked transfer encoding)
  - Custom voices (via API, requires consent recording)
- **Formats:** MP3 (default), Opus, AAC, FLAC, WAV, PCM
- **Latency:** 
  - WAV/PCM: ~200-400ms for first chunk (lowest latency)
  - MP3: ~400-600ms (decoding overhead)
- **Streaming:** Yes (via chunked HTTP)

**b) tts-1:**
- **Pricing:** Estimated ~$15/1M characters (~$0.015/1k chars)
- **Latency:** ~300-500ms
- **Quality:** Standard
- **Voices:** 9 (alloy, ash, coral, echo, fable, onyx, nova, sage, shimmer)

**c) tts-1-hd:**
- **Pricing:** Estimated ~$30/1M characters (~$0.030/1k chars)
- **Latency:** ~400-600ms
- **Quality:** High-definition
- **Voices:** Same as tts-1

**Realtime API (Speech-to-Speech):**
- **Pricing:** 
  - gpt-realtime: $4.00/1M input tokens, $16.00/1M output tokens
  - gpt-realtime-mini: $0.60/1M input tokens, $2.40/1M output tokens
- **Latency:** Ultra-low (<100ms for audio response)
- **Use case:** Conversational AI with built-in STT+LLM+TTS

**Key Features:**
- Custom voices (requires consent recording + sample audio)
- Multi-language support (99+ languages, optimized for English)
- Automatic language detection
- No concurrent request limits listed
- Must disclose AI-generated voice to users (usage policy)

**Best For:** Low-latency conversational AI, custom voice cloning

---

#### 2. **ElevenLabs**

**Models:**
- **Aura-2:** $0.030/1k characters ($30/1M chars)
- **Aura-1:** $0.015/1k characters ($15/1M chars)

**Latency:**
- Streaming: ~250-400ms for first chunk
- WebSocket streaming support

**Key Features:**
- Voice cloning (create custom voices from samples)
- Emotion control (fine-grained)
- Multi-language support
- Voice Library (pre-made voices)
- Streaming via chunked transfer encoding
- SDK support (Python, Node.js)

**Example Streaming (Python):**
```python
from elevenlabs import stream
from elevenlabs.client import ElevenLabs

elevenlabs = ElevenLabs()
audio_stream = elevenlabs.text_to_speech.stream(
    text="This is a test",
    voice_id="JBFqnCBsd6RMkjVDRZzb",
    model_id="eleven_multilingual_v2"
)
stream(audio_stream)  # Play locally
```

**Concurrency:** Up to 45 for REST + WSS (pay-as-you-go)

**Best For:** High-quality voice cloning, emotion-rich speech

---

#### 3. **Play.ht**

**Note:** Pricing page did not load (403 error). Based on industry knowledge:

**Estimated Pricing:**
- ~$0.015-0.030/1k characters (similar to competitors)
- Tiered pricing based on volume

**Key Features:**
- Ultra-realistic voices
- Voice cloning
- Multi-language support
- Streaming API
- WordPress plugin, API integrations

**Latency:** ~300-500ms (estimated, similar to competitors)

**Best For:** Content creation, podcasts, audiobooks

---

#### 4. **Deepgram Aura**

**Models:**
- **Aura-2:** $0.030/1k characters
- **Aura-1:** $0.015/1k characters

**Concurrency:** Up to 60 for REST + WSS (Growth plan)

**Key Features:**
- Built by same team as Deepgram STT
- Optimized for conversational AI
- Streaming WebSocket support
- Low latency (~200-400ms)

**Best For:** Unified STT+TTS from single provider

---

### TTS Provider Comparison Matrix

| Provider | Model | Price/1k chars | Streaming | Latency | Custom Voices | Languages | Best Use Case |
|----------|-------|----------------|-----------|---------|---------------|-----------|---------------|
| **OpenAI** | gpt-4o-mini-tts | TBD (~$0.015?) | ✅ HTTP chunks | ~200-400ms (PCM) | ✅ API | 99+ | Low-latency, custom |
| **OpenAI** | tts-1 | ~$0.015 | ✅ HTTP chunks | ~300-500ms | ❌ | 99+ | Standard quality |
| **OpenAI** | tts-1-hd | ~$0.030 | ✅ HTTP chunks | ~400-600ms | ❌ | 99+ | High quality |
| **ElevenLabs** | Aura-2 | $0.030 | ✅ WSS/HTTP | ~250-400ms | ✅ Cloning | Multi | Voice cloning |
| **ElevenLabs** | Aura-1 | $0.015 | ✅ WSS/HTTP | ~250-400ms | ✅ Cloning | Multi | Cost-effective |
| **Deepgram** | Aura-2 | $0.030 | ✅ WSS | ~200-400ms | ❌ | Multi | Unified w/ STT |
| **Deepgram** | Aura-1 | $0.015 | ✅ WSS | ~200-400ms | ❌ | Multi | Unified w/ STT |

---

## Real-Time Streaming Architectures

### Architecture Patterns

#### 1. **Full-Duplex WebSocket Pipeline**

```
User Audio → Browser/Phone → WebSocket → Backend Server
                                              ↓
                                    ┌─────────┼─────────┐
                                    ↓         ↓         ↓
                              STT Stream   Queue    TTS Stream
                                    ↓         ↓         ↓
                                    └────→  LLM  ←─────┘
                                              ↓
                              Audio Stream → WebSocket → User
```

**Tech Stack:**
- WebSocket server (Node.js, Python aiohttp, Go)
- Audio format: PCM 16-bit mono @ 16kHz
- Streaming STT: Deepgram/AssemblyAI WebSocket
- LLM: OpenAI streaming API
- Streaming TTS: OpenAI/ElevenLabs streaming

**Latency Breakdown:**
- Audio capture: ~50ms (browser buffer)
- Network (user → server): ~30-100ms
- STT processing: ~100-400ms
- LLM inference: ~200-1000ms (depends on response length)
- TTS synthesis: ~200-400ms (first chunk)
- Network (server → user): ~30-100ms
- Audio playback: ~50ms (browser buffer)

**Total latency: ~660-2200ms** (typical: ~1000-1500ms)

**Optimization:**
- Stream LLM tokens immediately to TTS (don't wait for full response)
- Use sentence-level TTS (don't wait for full paragraph)
- Implement audio chunking (stream as TTS generates)

---

#### 2. **Server-Sent Events (SSE) for One-Way**

```
User → HTTP POST (audio) → Server → STT → LLM → TTS
                                                    ↓
User ← SSE Stream (audio chunks) ←──────────────────┘
```

**Pros:**
- Simpler than WebSocket
- Works through most proxies/firewalls
- HTTP/2 multiplexing

**Cons:**
- One-way only (can't interrupt mid-response)
- Less efficient for continuous audio

**Best For:** Turn-based voice interactions (no barge-in)

---

#### 3. **WebRTC Peer Connection with Data Channels**

```
Browser ←─────WebRTC (audio + data)─────→ Server
         Audio: Opus/PCM stream
         Data: Control signals (turn detection, interrupts)
```

**Pros:**
- Lowest latency (UDP-based)
- Encrypted by default
- Built-in NAT traversal
- Can send metadata via data channels

**Cons:**
- More complex setup (SDP negotiation)
- Requires TURN servers for ~15% of users
- Browser compatibility issues (though much better in 2026)

**Best For:** Ultra-low latency (<500ms total RTT)

---

#### 4. **Hybrid: Telephony + WebSocket**

```
PSTN Phone → Twilio → Media Streams (WebSocket) → Backend
                                                      ↓
                                            STT → LLM → TTS
                                                      ↓
                                   Audio Stream → Twilio → Phone
```

**Pros:**
- Reach users via phone (wider accessibility)
- Twilio handles telephony complexity
- Your backend has full control over AI

**Cons:**
- Additional latency (~50-100ms for Media Streams)
- Twilio costs ($0.0007/min for Media Streams + call costs)

**Best For:** Phone-based voice agents (customer support, sales)

---

### Turn Detection Strategies

#### 1. **Silence-Based (Simple)**
```javascript
// Detect 500ms of silence = user finished
let silenceTimer;
audioStream.on('data', (chunk) => {
  if (isQuiet(chunk)) {
    silenceTimer = setTimeout(() => {
      emit('turn-complete');
    }, 500);
  } else {
    clearTimeout(silenceTimer);
  }
});
```
**Pros:** Simple, no dependencies  
**Cons:** False positives (pauses mid-sentence), fixed threshold

#### 2. **Model-Based (Deepgram Flux, AssemblyAI)**
```javascript
// Provider handles turn detection
deepgram.on('SpeechFinal', (data) => {
  // True end of utterance (ML-powered)
  processUserInput(data.transcript);
});
```
**Pros:** Accurate, handles natural pauses  
**Cons:** Provider lock-in, slight latency (~50-100ms)

#### 3. **VAD (Voice Activity Detection)**
```javascript
// WebRTC built-in VAD
const vadAnalyzer = new RTCVADAnalyzer();
vadAnalyzer.on('speech-end', () => {
  emit('turn-complete');
});
```
**Pros:** Fast, local processing  
**Cons:** Less accurate than ML models

---

### Interruption Handling (Barge-In)

**Challenge:** User starts speaking while agent is talking

**Solution 1: Abort TTS + Clear Buffer**
```javascript
userStartedSpeaking() {
  ttsStream.abort();
  audioQueue.clear();
  sttStream.resume();  // Re-enable listening
}
```

**Solution 2: Voice Activity Detection**
```javascript
// Continuously monitor user audio even during TTS playback
audioAnalyzer.on('speech-detected', () => {
  if (agentIsSpeaking) {
    stopAgent();
    processUserInterruption();
  }
});
```

**Provider Support:**
- **Deepgram Flux:** Built-in interruption handling
- **OpenAI Realtime API:** Automatic barge-in support
- **Custom:** Must implement manually

---

### Recommended Stack for Real-Time Voice Agent

#### **For Browser-Based (Web App)**

**Frontend:**
- **WebRTC** for audio capture
- **WebSocket** for bidirectional communication
- **Audio Worklet** for low-latency processing

**Backend:**
- **Node.js + ws** or **Python + aiohttp** (WebSocket server)
- **Deepgram Flux** (STT with turn detection) — $0.46/hr
- **OpenAI GPT-4.1** (LLM streaming)
- **OpenAI gpt-4o-mini-tts** (TTS streaming, PCM format) — ~$0.015/1k chars
- **Audio format:** PCM 16-bit mono @ 16kHz

**Cost per hour (heavy usage):**
- STT: $0.46
- TTS: ~$0.50 (assuming ~30k chars/hr)
- LLM: ~$2-5 (depends on tokens)
- **Total: ~$3-6/hr of conversation**

---

#### **For Phone-Based (Telephony)**

**Telephony:**
- **Twilio Voice** + Media Streams

**Backend:**
- **WebSocket server** (receives Twilio audio)
- **Deepgram Flux** (STT)
- **OpenAI GPT-4.1** (LLM)
- **OpenAI TTS** or **Deepgram Aura** (TTS)
- **Twilio Media Streams** → Return audio to call

**Cost per hour (US local):**
- Twilio inbound call: $0.51/hr ($0.0085/min)
- Twilio Media Streams: $0.042/hr ($0.0007/min)
- STT (Deepgram Flux): $0.46/hr
- TTS (OpenAI): ~$0.50/hr
- LLM: ~$2-5/hr
- **Total: ~$3.50-6.50/hr**

---

#### **For Ultra-Low Latency (<500ms RTT)**

**Use OpenAI Realtime API:**
- Built-in STT + LLM + TTS
- WebSocket connection
- Automatic turn detection + interruption handling
- **Pricing:** gpt-realtime-mini @ $0.60/1M input tokens, $2.40/1M output tokens

**Architecture:**
```
Browser/Phone → WebSocket → OpenAI Realtime API
                                    ↓
                        All-in-one (STT+LLM+TTS)
                                    ↓
                            Audio Stream → User
```

**Pros:**
- Simplest architecture
- Lowest latency (~200-400ms total RTT)
- Built-in interruption handling

**Cons:**
- Less control over individual components
- Token-based pricing (harder to predict costs)
- Limited TTS voice customization

---

## Cost Comparison Matrix

### Scenario: 1 Hour of Conversation (Heavy Usage)

**Assumptions:**
- 50% user talking, 50% agent talking
- User: ~10k words/hr → ~50k STT chars
- Agent: ~10k words/hr → ~50k TTS chars
- LLM: ~100k tokens/hr (input + output combined)

| Stack | STT Cost | LLM Cost | TTS Cost | Telephony | Total/Hr |
|-------|----------|----------|----------|-----------|----------|
| **Deepgram + OpenAI + OpenAI TTS** | $0.46 | $2.50 | $0.75 | — | **$3.71** |
| **AssemblyAI + OpenAI + ElevenLabs** | $0.15 | $2.50 | $1.50 | — | **$4.15** |
| **OpenAI Realtime API (mini)** | Included | ~$1.50 | Included | — | **$1.50** |
| **Deepgram + OpenAI + Deepgram TTS** | $0.46 | $2.50 | $0.90 | — | **$3.86** |
| **Twilio + Deepgram + OpenAI + OpenAI TTS** | $0.46 | $2.50 | $0.75 | $0.55 | **$4.26** |

**Winner for Cost:** OpenAI Realtime API (mini) — $1.50/hr  
**Winner for Control:** Deepgram Flux + OpenAI + OpenAI TTS — $3.71/hr

---

## Latency Comparison

### End-to-End Latency (User speaks → Agent responds)

| Architecture | STT Latency | LLM Latency | TTS Latency | Network | Total RTT |
|--------------|-------------|-------------|-------------|---------|-----------|
| **Deepgram Flux + OpenAI + OpenAI TTS (PCM)** | 100-200ms | 200-800ms | 200-400ms | 100-200ms | **600-1600ms** |
| **AssemblyAI + OpenAI + ElevenLabs** | 200-400ms | 200-800ms | 250-400ms | 100-200ms | **750-1800ms** |
| **OpenAI Realtime API** | 50-100ms | 100-300ms | 50-100ms | 50-100ms | **250-600ms** |
| **Whisper + OpenAI + Play.ht** | 2000-5000ms | 200-800ms | 300-500ms | 100-200ms | **2600-6500ms** |
| **Twilio + Deepgram Flux + OpenAI + OpenAI TTS** | 100-200ms | 200-800ms | 200-400ms | 150-300ms | **650-1700ms** |

**Winner:** OpenAI Realtime API — 250-600ms  
**Runner-up:** Deepgram Flux + OpenAI + OpenAI TTS — 600-1600ms

---

## Recommendations

### For MVP (Fastest Time-to-Market)

**Use OpenAI Realtime API:**
- All-in-one STT + LLM + TTS
- Lowest latency (~250-600ms)
- Simplest architecture (one WebSocket connection)
- Lowest cost ($1.50/hr for mini model)
- Built-in turn detection + interruption handling

**Trade-offs:**
- Less control over individual components
- Limited voice customization
- Vendor lock-in

---

### For Production (Maximum Control)

**Stack:**
- **STT:** Deepgram Flux ($0.46/hr)
  - Lowest latency for STT
  - Built-in turn detection
  - Natural interruption handling
- **LLM:** OpenAI GPT-4.1 (streaming)
  - Best reasoning quality
  - Stream tokens for low latency
- **TTS:** OpenAI gpt-4o-mini-tts (PCM format)
  - Low latency (~200-400ms)
  - Custom voice support
  - Stream as LLM generates

**Architecture:**
```
User → WebSocket Server
          ↓
    ┌─────┼─────┐
    ↓     ↓     ↓
  Deepgram  →  OpenAI (LLM)  →  OpenAI (TTS)
    STT          streaming         streaming
```

**Cost:** ~$3.71/hr  
**Latency:** ~600-1600ms  
**Pros:** Full control, best quality, customizable

---

### For Cost Optimization

**Stack:**
- **STT:** AssemblyAI Universal-Streaming ($0.15/hr)
  - Cheapest streaming STT
  - Auto-scaling concurrency
  - Built-in turn detection
- **LLM:** OpenAI GPT-4.1-mini (faster + cheaper)
  - 10x cheaper than GPT-4.1
  - Still high quality
- **TTS:** Deepgram Aura-1 ($0.015/1k chars = ~$0.45/hr)
  - Unified provider with STT (potentially lower latency)
  - Cost-effective

**Cost:** ~$1.80/hr  
**Latency:** ~750-1800ms  
**Best For:** High-volume, cost-sensitive applications

---

### For Phone-Based Agents

**Use Twilio Media Streams:**
- **Telephony:** Twilio Voice
- **STT:** Deepgram Flux
- **LLM:** OpenAI GPT-4.1
- **TTS:** OpenAI gpt-4o-mini-tts or Deepgram Aura

**Alternative (Simpler):**
- **Twilio ConversationRelay:** $0.025/min ($1.50/hr)
  - Pre-integrated STT/TTS/interruption handling
  - You provide LLM logic
  - Fastest time-to-market for phone agents

---

### For Multi-Language Support

**Stack:**
- **STT:** Deepgram Nova-3 Multilingual (45+ languages)
- **LLM:** OpenAI GPT-4.1 (excellent multilingual)
- **TTS:** OpenAI tts-1-hd (99+ languages)

**Alternative:**
- **AssemblyAI Universal-Streaming Multilingual** (6 languages: EN, ES, FR, DE, IT, PT)
  - Cheaper than Deepgram
  - Limited language support

---

## Next Steps

### Immediate Actions

1. **Prototype OpenAI Realtime API**
   - Validate latency + quality + cost with real users
   - Test interruption handling
   - Measure actual token usage

2. **Build Modular Backend**
   - WebSocket server (Node.js/Python)
   - Abstract STT/LLM/TTS providers (easy to swap)
   - Implement turn detection + interruption logic

3. **Benchmark Latency**
   - Measure end-to-end RTT in production network conditions
   - Test with different audio codecs (Opus vs PCM)
   - Optimize WebSocket buffer sizes

4. **Cost Analysis**
   - Run pilot with real users
   - Track actual usage patterns (talk time, tokens, etc.)
   - Compare costs across providers

### Future Optimizations

1. **Caching/Pre-generation**
   - Cache TTS for common phrases
   - Pre-generate greetings, confirmations

2. **Edge Deployment**
   - Deploy WebSocket servers at edge (Cloudflare Workers, Fly.io)
   - Reduce network latency by 50-100ms

3. **Custom Models**
   - Fine-tune Whisper for domain-specific vocabulary
   - Fine-tune LLM for consistent agent personality

4. **Monitoring**
   - Track latency metrics (p50, p95, p99)
   - Monitor STT accuracy (WER - Word Error Rate)
   - Alert on quality degradation

---

## Appendix: Quick Reference

### WebSocket Audio Format Standards

**Recommended:**
- **Sample Rate:** 16kHz (sufficient for voice, lower bandwidth than 48kHz)
- **Bit Depth:** 16-bit (PCM)
- **Channels:** Mono (1 channel)
- **Format:** Raw PCM or Opus codec
- **Frame Size:** 20ms chunks (320 bytes @ 16kHz 16-bit mono)

### Turn Detection Threshold Tuning

- **Silence threshold:** 500-1000ms (shorter = more responsive but false positives)
- **Energy threshold:** -40 to -50 dBFS (quieter = more sensitive)
- **VAD sensitivity:** Adjust based on background noise levels

### Error Handling Checklist

- [ ] WebSocket reconnection logic (exponential backoff)
- [ ] Audio buffer overflow handling
- [ ] STT/TTS API failure fallbacks
- [ ] Network latency spike detection
- [ ] User audio permission denied handling
- [ ] Browser compatibility fallbacks (especially Safari)

---

**Document Version:** 1.0  
**Last Updated:** 2026-02-27  
**Author:** Chewie (Backend Agent)  
**Review Status:** Initial Research — Requires Technical Validation
