# Open Source Voice Agent Stack Alternatives

Research compiled: 2026-02-27

This document provides a comprehensive overview of open source alternatives for building a voice agent stack, covering Speech-to-Text (STT), Text-to-Speech (TTS), Large Language Models (LLM), and Telephony components.

---

## 1. Speech-to-Text (STT)

### OpenAI Whisper

**Repository:** https://github.com/openai/whisper

**Overview:**
General-purpose speech recognition model trained on 680,000 hours of multilingual and multitask supervised data. Supports speech recognition, translation, and language identification.

**Latency Characteristics:**
- **Tiny:** ~10x faster than large (real-time capable on CPU)
- **Base:** ~7x faster than large
- **Small:** ~4x faster than large
- **Medium:** ~2x faster than large
- **Large:** Baseline (requires GPU for real-time)
- **Turbo:** ~8x faster than large (optimized version of large-v3)

Real-world latency:
- Tiny/Base: 50-200ms on CPU (good for real-time)
- Small/Medium: 200-500ms on GPU
- Large: 500ms-2s on GPU
- Turbo: 100-300ms on GPU (best quality/speed balance)

**Quality Comparison:**
- Industry-leading accuracy (WER <10% on English)
- Supports 99+ languages
- Robust to accents, background noise
- `.en` models perform better for English-only
- Turbo model: minimal quality degradation vs. large-v3

**Self-Hosting Requirements:**

| Model | Parameters | VRAM | RAM | CPU |
|-------|------------|------|-----|-----|
| Tiny | 39M | ~1 GB | 2 GB | 2 cores (real-time on CPU) |
| Base | 74M | ~1 GB | 2 GB | 4 cores |
| Small | 244M | ~2 GB | 4 GB | 8 cores or GPU |
| Medium | 769M | ~5 GB | 8 GB | GPU recommended |
| Large | 1550M | ~10 GB | 16 GB | GPU required |
| Turbo | 809M | ~6 GB | 12 GB | GPU required |

**Ease of Integration:**
- ✅ Simple pip install (`pip install openai-whisper`)
- ✅ Python API is straightforward
- ✅ Supports multiple audio formats
- ✅ Active community and excellent documentation
- ✅ Can run via CLI or Python
- ⚠️ Requires ffmpeg
- ⚠️ Rust toolchain for tiktoken

**Production Readiness:** ⭐⭐⭐⭐⭐
- Battle-tested by millions of users
- Regular updates from OpenAI
- MIT License

---

### Vosk

**Repository:** https://github.com/alphacep/vosk-api

**Overview:**
Offline speech recognition toolkit supporting 20+ languages. Designed for edge devices and embedded systems.

**Latency Characteristics:**
- **Zero latency** with streaming API
- Real-time factor: 0.2-0.5x (processes faster than real-time)
- Typical latency: 50-150ms on modest hardware
- Optimized for real-time streaming

**Quality Comparison:**
- Good accuracy for offline model (WER ~15-20% English)
- Not as accurate as Whisper but much faster
- Better suited for constrained vocabulary
- Supports speaker identification
- Good noise robustness

**Self-Hosting Requirements:**

| Model Size | VRAM | RAM | CPU | Use Case |
|------------|------|-----|-----|----------|
| Small (50MB) | N/A | 500 MB | 1 core | Mobile, IoT |
| Medium (1GB) | N/A | 1.5 GB | 2 cores | Desktop |
| Large (2GB) | N/A | 3 GB | 4 cores | Server |

**Ease of Integration:**
- ✅ Very easy installation
- ✅ Bindings for Python, Java, Node.js, C#, C++, Rust, Go
- ✅ Designed for production streaming
- ✅ Works on Raspberry Pi and Android
- ✅ No GPU required
- ✅ Docker support

**Production Readiness:** ⭐⭐⭐⭐
- Proven in production (chatbots, virtual assistants)
- Active development
- Apache 2.0 License
- Smaller community than Whisper

---

### Mozilla DeepSpeech (Archived)

**Repository:** https://github.com/mozilla/DeepSpeech (⚠️ **ARCHIVED**)

**Status:** Project discontinued in 2021. Consider **Coqui STT** as the spiritual successor.

---

### Coqui STT

**Repository:** https://github.com/coqui-ai/STT (Fork of DeepSpeech)

**Overview:**
Open source deep learning toolkit for speech-to-text. Community-driven successor to Mozilla DeepSpeech.

**Latency Characteristics:**
- Real-time factor: 0.3-0.7x
- Typical latency: 100-300ms on GPU
- Streaming support available
- CPU inference possible but slower

**Quality Comparison:**
- Comparable to DeepSpeech (WER ~10-15% with good model)
- Requires model training for best results
- Smaller community/fewer pre-trained models vs Whisper

**Self-Hosting Requirements:**
- **GPU:** 4-8 GB VRAM (NVIDIA recommended)
- **RAM:** 8 GB minimum
- **CPU:** 4+ cores if running on CPU

**Ease of Integration:**
- ⚠️ More complex than Whisper
- ⚠️ Smaller community
- ✅ Python bindings
- ⚠️ Requires model training for optimal results

**Production Readiness:** ⭐⭐⭐
- Community-maintained
- Less active than Whisper/Vosk
- Good for custom model training

---

### wav2vec 2.0

**Repository:** https://github.com/facebookresearch/fairseq (Part of Fairseq)

**Overview:**
Facebook AI's self-supervised learning framework for speech recognition.

**Latency Characteristics:**
- Similar to Whisper medium/large
- 300-800ms on GPU
- Not optimized for real-time streaming

**Quality Comparison:**
- State-of-the-art on academic benchmarks
- Requires fine-tuning for production use
- Excellent for low-resource languages

**Self-Hosting Requirements:**
- **GPU:** 8-16 GB VRAM
- **RAM:** 16 GB+
- **CPU:** GPU required for reasonable performance

**Ease of Integration:**
- ⚠️ Research-focused, not production-ready out of box
- ⚠️ Requires Fairseq framework knowledge
- ⚠️ Complex setup

**Production Readiness:** ⭐⭐
- Academic/research tool
- Not recommended for production without significant effort

---

## 2. Text-to-Speech (TTS)

### Piper TTS

**Repository:** https://github.com/rhasspy/piper

**Overview:**
Fast, local neural text-to-speech system optimized for edge devices. Uses VITS architecture.

**Status:** ⚠️ **Repository archived October 2025**

**Latency Characteristics:**
- **Very fast:** 50-200ms for short sentences
- Real-time factor: 0.1-0.3x (much faster than real-time)
- Optimized for CPU inference
- Streaming capable

**Quality Comparison:**
- Good natural quality (not as good as ElevenLabs)
- Multiple voices available per language
- Consistent pronunciation
- Lacks expressiveness of larger models
- Best for simple, clear TTS

**Self-Hosting Requirements:**

| Component | Requirement |
|-----------|-------------|
| GPU | Not required (CPU optimized) |
| RAM | 1-2 GB |
| CPU | 2-4 cores |
| Storage | 50-200 MB per voice |

**Ease of Integration:**
- ✅ Very simple installation
- ✅ Python API
- ✅ CLI interface
- ✅ Docker support
- ✅ Runs on Raspberry Pi
- ⚠️ Project archived (community forks available)

**Production Readiness:** ⭐⭐⭐⭐
- Fast and stable
- MIT License
- Archived but functional
- Community forks may continue development

---

### Coqui XTTS

**Repository:** https://github.com/coqui-ai/TTS

**Overview:**
Deep learning toolkit for Text-to-Speech with support for voice cloning, multi-speaker, and multi-lingual models. XTTS v2 supports 16 languages.

**Latency Characteristics:**
- **XTTS v2:** 500ms-2s for voice cloning (depends on length)
- **Faster models (Tacotron2, etc.):** 100-500ms
- Real-time capable on GPU
- Streaming support available

**Quality Comparison:**
- **XTTS:** Excellent quality, near ElevenLabs for voice cloning
- Supports emotion and prosody
- Multiple model architectures (VITS, Tacotron2, GlowTTS, etc.)
- Voice cloning from 6-10 seconds of audio
- 16 languages in XTTS v2

**Self-Hosting Requirements:**

| Model | VRAM | RAM | CPU | Notes |
|-------|------|-----|-----|-------|
| XTTS v2 | 6-8 GB | 8 GB | GPU required | Voice cloning |
| VITS | 4 GB | 4 GB | GPU recommended | Fast, good quality |
| Tacotron2 | 4 GB | 4 GB | GPU recommended | Classic |
| Lightweight | N/A | 2 GB | 4 cores | CPU inference |

**Ease of Integration:**
- ✅ Excellent Python API
- ✅ Docker support
- ✅ Web server included
- ✅ Pre-trained models available
- ✅ Active community
- ⚠️ Complex for beginners

**Production Readiness:** ⭐⭐⭐⭐⭐
- Battle-tested
- Active development
- MPL 2.0 License
- Extensive documentation

---

### Bark

**Repository:** https://github.com/suno-ai/bark

**Overview:**
Transformer-based TTS model that can generate highly realistic, multilingual speech with background noise, music, and sound effects.

**Latency Characteristics:**
- **Slow:** 5-30 seconds for short phrases
- Not suitable for real-time voice agents
- Heavy GPU requirements
- No streaming

**Quality Comparison:**
- **Excellent** prosody and emotion
- Can generate non-verbal sounds (laughter, sighs)
- Can include background music/noise
- Very natural but inconsistent
- Best for content generation, not real-time

**Self-Hosting Requirements:**
- **GPU:** 12-16 GB VRAM (consumer GPU)
- **RAM:** 16 GB+
- **CPU:** GPU required

**Ease of Integration:**
- ✅ Simple Python API
- ⚠️ Very slow
- ⚠️ Resource intensive
- ⚠️ Not designed for real-time

**Production Readiness:** ⭐⭐
- Good for creative content
- **Not suitable for voice agents** (too slow)
- MIT License

---

### Tortoise TTS

**Repository:** https://github.com/neonbjb/tortoise-tts

**Overview:**
Multi-voice TTS system focused on quality over speed.

**Latency Characteristics:**
- **Very slow:** 10-60 seconds for short sentences
- Quality mode vs. fast mode tradeoff
- Not suitable for real-time

**Quality Comparison:**
- Excellent quality and prosody
- Voice cloning from samples
- Very natural but extremely slow

**Self-Hosting Requirements:**
- **GPU:** 8-16 GB VRAM
- **RAM:** 16 GB+
- **CPU:** GPU required

**Ease of Integration:**
- ⚠️ Slow and complex
- ⚠️ Not designed for real-time

**Production Readiness:** ⭐⭐
- **Not suitable for voice agents** (too slow)
- Apache 2.0 License

---

### VITS (Standalone)

**Repository:** https://github.com/jaywalnut310/vits

**Overview:**
Original VITS implementation (Conditional Variational Autoencoder with Adversarial Learning for End-to-End TTS).

**Latency Characteristics:**
- Fast: 100-300ms on GPU
- Real-time capable
- Streaming possible

**Quality Comparison:**
- Good quality
- Better than Piper, not as good as XTTS
- Consistent output

**Self-Hosting Requirements:**
- **GPU:** 4-6 GB VRAM
- **RAM:** 8 GB
- **CPU:** GPU recommended

**Ease of Integration:**
- ⚠️ Requires training for custom voices
- ⚠️ Research code, not production-ready
- ⚠️ Less documentation than Coqui

**Production Readiness:** ⭐⭐⭐
- Good for custom voices
- Requires effort to productionize

---

## 3. Large Language Models (LLM)

### Llama 3 / 3.1 / 3.2

**Repository:** https://github.com/meta-llama/llama  
**New Repos:** https://github.com/meta-llama/llama-models, https://github.com/meta-llama/llama-toolchain

**Overview:**
Meta's open foundation models ranging from 1B to 405B parameters. Llama 3.1/3.2 includes function calling and multimodal capabilities.

**Latency Characteristics:**

| Model | Tokens/sec (GPU) | Latency (first token) | Use Case |
|-------|------------------|----------------------|----------|
| Llama 3.2 1B | 100-200 | 50-100ms | Edge, mobile |
| Llama 3.2 3B | 80-150 | 100-150ms | Edge |
| Llama 3 8B | 50-100 | 150-300ms | Production |
| Llama 3.1 70B | 10-30 | 500ms-1s | High quality |
| Llama 3.1 405B | 2-10 | 1-3s | Research |

**Quality Comparison:**
- 8B: Competitive with GPT-3.5
- 70B: Competitive with GPT-4 on many tasks
- 405B: SOTA open model
- Excellent instruction following
- Good function calling (3.1+)

**Self-Hosting Requirements:**

| Model | VRAM (fp16) | VRAM (4-bit) | RAM | CPU | Notes |
|-------|-------------|--------------|-----|-----|-------|
| 1B | 2 GB | 1 GB | 4 GB | 4 cores | CPU possible |
| 3B | 6 GB | 2 GB | 8 GB | 8 cores | |
| 8B | 16 GB | 5 GB | 16 GB | 16 cores | Single GPU |
| 70B | 140 GB | 40 GB | 64 GB | 32 cores | Multi-GPU or 4-bit |
| 405B | 810 GB | 200 GB | 256 GB | 64 cores | Multi-GPU cluster |

**Ease of Integration:**
- ✅ Excellent ecosystem (Ollama, vLLM, llama.cpp, etc.)
- ✅ Hugging Face integration
- ✅ OpenAI-compatible APIs (via vLLM, Ollama)
- ✅ Great documentation
- ⚠️ Requires license acceptance

**Production Readiness:** ⭐⭐⭐⭐⭐
- Industry standard
- Proven at scale
- Custom license (permissive for most uses)
- Active community

**Recommended for Voice Agents:**
- **Llama 3 8B** for balance of quality/speed
- **Llama 3.2 3B** for low-latency edge deployment

---

### Mistral 7B / Mixtral 8x7B / 8x22B

**Repository:** https://github.com/mistralai/mistral-inference

**Overview:**
Mistral AI's family of models including dense (7B, Nemo 12B, Large 2 123B) and sparse MoE (Mixtral 8x7B, 8x22B) architectures.

**Latency Characteristics:**

| Model | Tokens/sec (GPU) | Latency (first token) |
|-------|------------------|----------------------|
| Mistral 7B | 60-120 | 100-200ms |
| Nemo 12B | 40-80 | 150-250ms |
| Mixtral 8x7B | 30-70 | 200-400ms |
| Mixtral 8x22B | 15-40 | 400-800ms |
| Codestral 22B | 20-50 | 300-600ms |

**Quality Comparison:**
- **Mistral 7B:** Competitive with Llama 2 13B
- **Nemo 12B:** Strong multilingual, good for assistants
- **Mixtral 8x7B:** Competitive with Llama 2 70B (much faster)
- **Mixtral 8x22B:** Excellent quality, rivals GPT-4
- **Codestral:** Top-tier code generation

**Self-Hosting Requirements:**

| Model | VRAM (fp16) | VRAM (4-bit) | RAM | CPU |
|-------|-------------|--------------|-----|-----|
| Mistral 7B | 14 GB | 4 GB | 16 GB | 16 cores |
| Nemo 12B | 24 GB | 6 GB | 24 GB | 16 cores |
| Mixtral 8x7B | 90 GB | 24 GB | 64 GB | 32 cores |
| Mixtral 8x22B | 280 GB | 70 GB | 128 GB | 64 cores |

**Ease of Integration:**
- ✅ Excellent tooling (official inference lib)
- ✅ vLLM and Ollama support
- ✅ Function calling support
- ✅ Good documentation
- ✅ OpenAI-compatible APIs

**Production Readiness:** ⭐⭐⭐⭐⭐
- Production-focused
- Apache 2.0 License (most models)
- Some models have custom licenses (Codestral, Large 2)

**Recommended for Voice Agents:**
- **Mistral 7B** or **Nemo 12B** for production

---

### Qwen 2.5

**Repository:** https://github.com/QwenLM/Qwen2.5

**Overview:**
Alibaba's Qwen family. Strong multilingual support, excellent code generation. Sizes from 0.5B to 72B.

**Latency Characteristics:**
- Similar to Llama/Mistral of equivalent size
- Optimized for Chinese and English
- Fast inference with vLLM

**Quality Comparison:**
- Competitive with Llama 3
- Excellent for Chinese language
- Strong code and math capabilities

**Self-Hosting Requirements:**
- Similar to Llama of equivalent size
- 7B: ~16 GB fp16, ~4 GB 4-bit

**Ease of Integration:**
- ✅ Hugging Face integration
- ✅ vLLM support
- ✅ Good documentation

**Production Readiness:** ⭐⭐⭐⭐
- Apache 2.0 License
- Growing community

---

### Phi-3

**Repository:** https://huggingface.co/microsoft/Phi-3-mini-4k-instruct

**Overview:**
Microsoft's small language models (3.8B, 7B, 14B) optimized for quality at small sizes.

**Latency Characteristics:**
- **Very fast** due to small size
- Phi-3 Mini (3.8B): 80-150 tokens/sec
- Low first-token latency (50-150ms)

**Quality Comparison:**
- Phi-3 Mini: Competitive with much larger models
- Excellent quality-to-size ratio
- Good for reasoning tasks
- Limited context (4k-128k depending on version)

**Self-Hosting Requirements:**
- **Phi-3 Mini (3.8B):** 8 GB VRAM, 2 GB 4-bit
- Very efficient

**Ease of Integration:**
- ✅ Hugging Face
- ✅ ONNX Runtime optimized
- ✅ Ollama support

**Production Readiness:** ⭐⭐⭐⭐
- MIT License
- Optimized for edge

**Recommended for Voice Agents:**
- **Phi-3 Mini** for ultra-low latency

---

### DeepSeek V2 / DeepSeek Coder V2

**Repository:** https://github.com/deepseek-ai/DeepSeek-V2

**Overview:**
Mixture-of-Experts models from DeepSeek. Excellent performance, especially for code.

**Latency Characteristics:**
- MoE architecture: faster than dense equivalent
- Competitive latency despite large size

**Quality Comparison:**
- Competitive with top proprietary models
- Excellent code generation

**Self-Hosting Requirements:**
- Large models (236B total, ~21B active)
- Requires multi-GPU or extreme quantization

**Ease of Integration:**
- ✅ vLLM support
- ⚠️ Large resource requirements

**Production Readiness:** ⭐⭐⭐⭐
- MIT License
- Active development

---

## 4. Telephony

### Asterisk

**Repository:** https://github.com/asterisk/asterisk

**Overview:**
The most established open source PBX (Private Branch Exchange) and telephony toolkit. Powers millions of phone systems worldwide.

**Latency Characteristics:**
- **Very low:** <50ms internal processing
- Audio codec latency: 20-60ms (depends on codec)
- Overall call latency: 100-300ms (typical VoIP)
- Real-time performance (designed for telephony)

**Quality Comparison:**
- Industry standard
- Excellent voice quality with proper configuration
- Supports all major codecs (G.711, G.729, Opus, etc.)
- Battle-tested in production for 20+ years
- Handles thousands of concurrent calls

**Self-Hosting Requirements:**

| Scale | CPU | RAM | Network | Storage |
|-------|-----|-----|---------|---------|
| Small (<50 calls) | 2-4 cores | 2-4 GB | 10 Mbps | 20 GB |
| Medium (<200 calls) | 8-16 cores | 8-16 GB | 100 Mbps | 100 GB |
| Large (<1000 calls) | 32+ cores | 32+ GB | 1 Gbps | 500 GB |

- **No GPU required**
- Can run on Raspberry Pi for small deployments
- Scales to multi-server clusters

**Ease of Integration:**
- ⚠️ Steep learning curve (complex configuration)
- ✅ Extensive documentation
- ✅ Large community
- ✅ Many GUI frontends (FreePBX, etc.)
- ✅ Supports SIP, PJSIP, IAX2, WebRTC
- ✅ AGI (Asterisk Gateway Interface) for external apps
- ✅ ARI (Asterisk REST Interface) for modern integration
- ✅ Built-in IVR, voicemail, conferencing

**Production Readiness:** ⭐⭐⭐⭐⭐
- Most mature telephony platform
- GPLv2 License (open source)
- Commercial support available (Sangoma)
- Proven at massive scale
- Integrates with PSTN, SIP trunks, WebRTC

**Integration with Voice Agent:**
- Use ARI (REST API) to control calls
- Route audio to STT/TTS/LLM pipeline
- WebSocket support for real-time audio streaming
- Can interface with AI via external scripts

---

### FreeSWITCH

**Repository:** https://github.com/signalwire/freeswitch

**Overview:**
Modern, scalable telephony platform. Designed for cloud-native deployments. Originally created by Asterisk developers as a "next generation" system.

**Latency Characteristics:**
- **Very low:** <30ms internal processing
- Optimized for high performance
- Audio codec latency: 20-60ms
- Overall call latency: 80-250ms (typical)
- Better performance than Asterisk at scale

**Quality Comparison:**
- Excellent voice quality
- Modern architecture (more efficient than Asterisk)
- Supports all major codecs including HD audio
- Designed for video + voice
- Better WebRTC support than Asterisk

**Self-Hosting Requirements:**

| Scale | CPU | RAM | Network | Storage |
|-------|-----|-----|---------|---------|
| Small (<100 calls) | 4 cores | 4 GB | 10 Mbps | 20 GB |
| Medium (<500 calls) | 16 cores | 16 GB | 100 Mbps | 100 GB |
| Large (<5000 calls) | 64+ cores | 64+ GB | 1 Gbps | 500 GB |

- **No GPU required**
- Can run on Raspberry Pi (small scale)
- Scales horizontally

**Ease of Integration:**
- ⚠️ Steep learning curve (different from Asterisk)
- ✅ Better API design than Asterisk
- ✅ Event Socket Layer (ESL) for external control
- ✅ WebRTC, SIP, Verto support
- ✅ XML configuration (easier to generate)
- ✅ Excellent for cloud deployments
- ✅ Built-in video conferencing
- ✅ mod_signalwire for cloud integration

**Production Readiness:** ⭐⭐⭐⭐⭐
- Proven at scale (powers SignalWire, others)
- MPL 1.1 License (open source)
- Commercial support via SignalWire
- Modern architecture
- Better for new projects than Asterisk

**Integration with Voice Agent:**
- ESL (Event Socket Layer) for call control
- External media for routing audio to AI pipeline
- WebRTC for browser-based clients
- Better API for AI integration than Asterisk

---

### Kamailio

**Repository:** https://github.com/kamailio/kamailio

**Overview:**
High-performance SIP proxy/router. Not a full PBX, but excellent for routing and scaling SIP traffic.

**Latency Characteristics:**
- **Extremely low:** <10ms routing latency
- Designed for carrier-grade performance
- Can handle 100k+ calls per second (routing only)

**Quality Comparison:**
- Not a media server (routes SIP signaling only)
- Often paired with Asterisk or FreeSWITCH for media
- Excellent for scaling SIP infrastructure

**Self-Hosting Requirements:**
- **Very lightweight:** 2-4 cores, 4 GB RAM for large deployments
- No media processing (no heavy CPU/RAM needs)

**Ease of Integration:**
- ⚠️ Very complex configuration
- ⚠️ Requires deep SIP knowledge
- ✅ Extremely flexible
- ⚠️ Not a complete solution (needs media server)

**Production Readiness:** ⭐⭐⭐⭐
- Carrier-grade
- GPL License
- Used by major telecom providers
- **Not recommended as primary choice** (use Asterisk or FreeSWITCH)

---

### OpenSIPS

**Repository:** https://github.com/OpenSIPS/opensips

**Overview:**
Similar to Kamailio—SIP proxy/router focused on scalability and flexibility.

**Latency Characteristics:**
- Very low latency (routing only)
- Designed for high call volumes

**Quality Comparison:**
- Similar to Kamailio
- Routes SIP, doesn't process media

**Self-Hosting Requirements:**
- Lightweight, similar to Kamailio

**Ease of Integration:**
- ⚠️ Complex
- ⚠️ Requires SIP expertise

**Production Readiness:** ⭐⭐⭐⭐
- Carrier-grade
- GPL License
- **Not recommended as primary choice**

---

## Summary & Recommendations

### For a Voice Agent MVP:

#### STT (Speech-to-Text)
**Recommendation:** **Whisper Turbo** or **Vosk**
- **Whisper Turbo:** Best quality, good latency on GPU (~100-300ms), easy integration
- **Vosk:** Best for low-latency streaming (<150ms), runs on CPU, smaller models

#### TTS (Text-to-Speech)
**Recommendation:** **Piper TTS** or **Coqui TTS (VITS)**
- **Piper:** Fastest (50-200ms), CPU-friendly, simple (⚠️ archived but functional)
- **Coqui VITS:** Great quality, real-time on GPU, more voices

#### LLM (Language Model)
**Recommendation:** **Llama 3.2 3B** or **Mistral 7B** or **Phi-3 Mini**
- **Llama 3.2 3B:** Best latency/quality balance for real-time
- **Mistral 7B:** Excellent quality, good performance
- **Phi-3 Mini:** Ultra-low latency, excellent for simple conversations

#### Telephony
**Recommendation:** **FreeSWITCH**
- Modern architecture
- Better WebRTC support
- Easier API integration for AI
- Good documentation
- Alternative: **Asterisk** (more mature, larger community)

---

### Latency Budget for Real-Time Voice Agent

| Component | Target Latency | Tool |
|-----------|----------------|------|
| STT | <200ms | Whisper Turbo / Vosk |
| LLM | <500ms | Llama 3.2 3B / Phi-3 Mini |
| TTS | <200ms | Piper / Coqui VITS |
| Telephony | <100ms | FreeSWITCH |
| **Total** | **<1000ms** | **End-to-end** |

**Key:** For natural conversation, aim for <1.5s total latency. <1s is excellent.

---

### Self-Hosting Stack Recommendation

**Minimum Viable Stack (Single GPU Server):**
- **GPU:** NVIDIA RTX 4090 (24 GB VRAM) or A6000 (48 GB)
- **RAM:** 64 GB
- **CPU:** 16-32 cores
- **Storage:** 500 GB NVMe SSD

**Components:**
- **STT:** Whisper Turbo (6 GB VRAM)
- **LLM:** Llama 3.2 8B 4-bit (5 GB VRAM) or Mistral 7B 4-bit (4 GB VRAM)
- **TTS:** Piper (CPU) or Coqui VITS (4 GB VRAM)
- **Telephony:** FreeSWITCH (CPU)

**Total VRAM:** ~15-20 GB (fits on single RTX 4090)

**Budget Stack (No GPU):**
- **STT:** Vosk (CPU)
- **LLM:** Llama 3.2 3B quantized (CPU) or hosted API
- **TTS:** Piper (CPU)
- **Telephony:** FreeSWITCH (CPU)
- **Hardware:** 32 GB RAM, 16 cores, no GPU

---

## License Summary

| Component | License | Commercial Use |
|-----------|---------|----------------|
| Whisper | MIT | ✅ Free |
| Vosk | Apache 2.0 | ✅ Free |
| Piper | MIT | ✅ Free (archived) |
| Coqui TTS | MPL 2.0 | ✅ Free |
| Llama 3 | Custom (permissive) | ✅ Free (with conditions) |
| Mistral 7B | Apache 2.0 | ✅ Free |
| Phi-3 | MIT | ✅ Free |
| Asterisk | GPLv2 | ✅ Free (open source) |
| FreeSWITCH | MPL 1.1 | ✅ Free (open source) |

---

## Additional Resources

### Inference Servers (for LLMs)
- **vLLM:** https://github.com/vllm-project/vllm (fastest)
- **Ollama:** https://ollama.com (easiest)
- **llama.cpp:** https://github.com/ggerganov/llama.cpp (CPU optimized)
- **TGI (Text Generation Inference):** https://github.com/huggingface/text-generation-inference

### Integration Frameworks
- **LangChain:** https://github.com/langchain-ai/langchain
- **LlamaIndex:** https://github.com/run-llama/llama_index
- **Haystack:** https://github.com/deepset-ai/haystack

### Monitoring & Observability
- **Prometheus + Grafana** for metrics
- **OpenTelemetry** for tracing
- **Weights & Biases** for ML monitoring

---

**Document Status:** ✅ Complete  
**Last Updated:** 2026-02-27  
**Next Steps:** Select stack components and create integration architecture
