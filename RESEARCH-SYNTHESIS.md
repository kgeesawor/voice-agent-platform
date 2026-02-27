# Voice Agent MVP — Research Synthesis

**Synthesized:** 2026-02-27  
**Sources:** 7 research documents (145KB total)  
**Beads ID:** CL-mks

---

## TL;DR — The Final Stack Recommendation

| Component | **Choice** | **Why** | **Alternative** |
|-----------|------------|---------|-----------------|
| **Framework** | **LiveKit Agents** | 9.5k ⭐, MCP support, telephony built-in, extremely active | Pipecat (50+ integrations) |
| **STT** | **Sherpa-ONNX** | 10.5k ⭐, MIT, runs on CPU/Pi, streaming | Whisper Large v3 Turbo (quality) |
| **TTS** | **OHF-Voice/piper1-gpl** | Active fork of archived Piper, MIT | Fish Speech (quality), Chatterbox (MIT) |
| **LLM** | **Llama 3.2 3B** (vLLM) | Meta license, <500ms TTFT, fits on A10G | Llama 3.1 70B for quality |
| **VAD** | **Silero VAD** | MIT, <20ms, industry standard | TEN-VAD (streaming) |
| **Telephony** | **Jambonz + FreeSWITCH** | MIT, open source Twilio alternative | LiveKit SIP (built-in) |
| **WebRTC** | **LiveKit** (built into agents) | Apache 2.0, handles browser + SIP | — |

**Estimated Latency:** <1200ms end-to-end  
**Estimated Cost:** ~$2-4/hr server (Hetzner) for unlimited concurrent calls

---

## Critical Discoveries

### ⚠️ Abandoned Projects — DO NOT USE
| Project | Status | Replacement |
|---------|--------|-------------|
| **Piper TTS** (rhasspy/piper) | **ARCHIVED Oct 2025** | OHF-Voice/piper1-gpl |
| **Coqui TTS** | **Abandoned Aug 2024** | Fish Speech, Chatterbox |
| **NanoClaw** | Text-only | OpenClaw (voice native) |

### ✅ Latest Releases (Verified Current)
| Component | Latest Version | Release Date |
|-----------|---------------|--------------|
| Whisper | Large v3 Turbo | Current |
| Deepgram | nova-3, SDK v6.0.1 | Feb 24, 2026 |
| LiveKit Agents | Active daily commits | Today |
| Pipecat | Active (31 min ago) | Today |
| Llama | 3.2 (3B, 11B, 90B) | Current |
| Sherpa-ONNX | 1.10.43+ | Active |

---

## Framework Comparison Matrix

| Framework | Stars | Last Commit | Telephony | MCP | Streaming | License |
|-----------|-------|-------------|-----------|-----|-----------|---------|
| **LiveKit Agents** | 9.5k | 31 min ago | ✅ SIP native | ✅ | ✅ | Apache 2.0 |
| **Pipecat** | — | 31 min ago | ✅ Daily | ❌ | ✅ | OSS |
| **TEN Framework** | 10.1k | 5 hrs ago | ✅ Extension | ❌ | ✅ | Apache 2.0* |
| **OpenAI Agents JS** | 2.4k | 26 min ago | ❌ | ❌ | ✅ | MIT |

**Winner:** LiveKit Agents (MCP support is crucial for tool use, SIP native for telephony)

---

## Startup Landscape Summary

### Funded Players (Don't Compete, Learn From)
| Company | Funding | Key Innovation |
|---------|---------|----------------|
| **Vapi** | Series A+ | 4.2K config points, dev experience |
| **Bland AI** | Series B ($250M+) | Custom models, no OpenAI dependency |
| **Retell AI** | Series A | 600ms latency benchmark |
| **Hume AI** | $50M | Emotion detection layer |
| **Deepgram** | $72M | Unified voice agent API |
| **ElevenLabs** | $80M | 32-language TTS quality king |

**Our positioning:** Multi-agent coordination layer (none of these do it)

---

## Production Architecture Patterns

### Industry Standard Pipeline
```
Audio In → VAD → STT (streaming) → LLM (streaming) → TTS (streaming) → Audio Out
             ↑                            ↓
         Interrupt                    Context
         Detection                    Memory
```

### Latency Budget (Target: <1500ms)
| Stage | Target | Our Stack |
|-------|--------|-----------|
| VAD | <20ms | Silero ✅ |
| STT | 100-200ms | Sherpa-ONNX ✅ |
| LLM (TTFT) | 200-500ms | Llama 3.2 3B ✅ |
| TTS | 100-200ms | Piper1-GPL ✅ |
| Network | 100-200ms | — |
| **Total** | **<1200ms** | **Achievable** |

### Turn-Taking Patterns (from Retell, Hume)
1. **Server-side VAD:** Silero detects speech end → triggers LLM
2. **Semantic turn detection:** Transformer model (LiveKit has this)
3. **Interruption handling:** Stop TTS on speech detection
4. **Backchanneling:** Agent says "mhm" during pauses

---

## Hidden Gems Discovered

| Project | Stars | Why It's Interesting |
|---------|-------|---------------------|
| **Sherpa-ONNX** | 10.5k | STT+TTS, runs on Raspberry Pi, 12 languages |
| **MLX-Audio** | 6.1k | Apple Silicon optimized STT/TTS |
| **AVA-AI** | 783 | Asterisk voice agent, very active |
| **Chatterbox** | 9.9k | Resemble's MIT TTS, 0.5s cloning |
| **Fish Speech** | 17.2k | Zero-shot TTS, commercial license |
| **Stimm** | — | Dual-agent pattern (fast + supervisor) |

---

## Open Source vs. Proprietary Trade-offs

| Aspect | Proprietary (Deepgram, ElevenLabs) | Open Source (Our Stack) |
|--------|-----------------------------------|------------------------|
| **Setup** | Minutes | Hours |
| **Latency** | 100-200ms STT | 200-400ms STT |
| **Voice Quality** | Excellent | Good-Very Good |
| **Cost at Scale** | High ($1.44/hr/call) | Low ($2-4/hr server) |
| **Lock-in** | Yes | No |
| **Customization** | Limited | Full |

**Verdict:** Open source is viable for production. Trade-off is setup time vs. ongoing cost.

---

## Multi-Agent Coordination (Our Differentiator)

**What startups DON'T do:**
- Multi-agent handoffs during calls
- Parallel agent execution
- Session memory across agents
- Human supervisor intervention

**What we're building:**
```
                    ┌─────────────────┐
                    │   Supervisor    │
                    │   (Human UI)    │
                    └────────┬────────┘
                             │ Intervention
              ┌──────────────┼──────────────┐
              ▼              ▼              ▼
        ┌──────────┐  ┌──────────┐  ┌──────────┐
        │Scheduler │  │Negotiator│  │Escalation│
        │  Agent   │  │  Agent   │  │  Agent   │
        └──────────┘  └──────────┘  └──────────┘
              │              │              │
              └──────────────┴──────────────┘
                             │
                      ┌──────────────┐
                      │ Voice Pipeline│
                      │ (LiveKit)     │
                      └──────────────┘
```

---

## Recommended Next Steps

### Phase 1: Voice Pipeline (Week 1)
1. Deploy LiveKit Agents locally
2. Integrate Sherpa-ONNX (STT) + Piper1-GPL (TTS)
3. Add Llama 3.2 3B via vLLM
4. Test single-call latency

### Phase 2: Telephony (Week 2)
1. Set up Jambonz or LiveKit SIP
2. Connect to VoIP provider
3. Test outbound calls

### Phase 3: Multi-Agent (Week 3-4)
1. Integrate with OpenClaw for agent orchestration
2. Build coordinator pattern
3. Add supervisor dashboard

---

## Research Documents Index

| Document | Size | Focus |
|----------|------|-------|
| `deep-landscape-research.md` | 25KB | Startup funding, market analysis |
| `github-scan.md` | 20KB | Repo activity, hidden gems |
| `open-source-stack.md` | 25KB | Component selection, VRAM reqs |
| `voice-infrastructure.md` | 30KB | STT/TTS/WebRTC/telephony |
| `pi-alternatives-research.md` | 21KB | Framework comparison |
| `strategic-analysis.md` | 10KB | Positioning, differentiation |
| `openclaw-nanoclaw-research.md` | 14KB | OpenClaw voice capabilities |

**Total research:** 145KB across 7 documents

---

## Final Verdict

**We're ready to build.** The research confirms:

1. ✅ Open source stack is production-viable
2. ✅ LiveKit Agents is the framework (MCP, SIP, active)
3. ✅ Sherpa-ONNX + Piper1-GPL for STT/TTS (MIT licensed)
4. ✅ Multi-agent coordination is our unique positioning
5. ⚠️ Avoid: Piper (archived), Coqui (abandoned)

**Gating question for Kushal:** Do we proceed with implementation or need more research on any specific area?
