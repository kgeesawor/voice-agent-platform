# Voice Agent MVP — Strategic Analysis

**Date:** 2026-02-27  
**Analyst:** Ender (Strategist)  
**Beads:** CL-mks  
**Input:** Chewie's platform research (`openclaw-nanoclaw-research.md`)

---

## Executive Summary

The real-time voice agent market is exploding. OpenAI Realtime, ElevenLabs Conversational AI, Vapi, Bland, Retell — everyone's racing to own the "voice AI agent" category.

**Our position:** We're not building another voice AI platform. We're building on OpenClaw — which already has voice infrastructure — and adding coordination layer for multi-agent voice workflows.

**The whitespace:** Everyone's building single-agent voice. No one's doing multi-agent voice coordination well.

---

## 1. Competitive Landscape

### Tier 1: Platform Players (Building Infrastructure)

| Player | Focus | Strength | Weakness | Pricing |
|--------|-------|----------|----------|---------|
| **OpenAI Realtime** | End-to-end voice | Native GPT-4o voice, low latency | Expensive, closed ecosystem | $0.06/min (audio) |
| **ElevenLabs** | TTS + Conversational AI | Best voice quality, streaming | Agent layer is new | $0.30/1k chars |
| **Deepgram** | STT | Fastest transcription (300ms) | No TTS, no agent layer | $0.0043/min |
| **Hume AI** | Emotion-aware | Unique emotion detection | Niche, early | $0.07/min |

### Tier 2: Voice Agent Platforms (Building Products)

| Player | Target | Strength | Weakness | Pricing |
|--------|--------|----------|----------|---------|
| **Vapi** | Developers | Clean API, function calling | Call center focus | $0.05/min + provider |
| **Bland AI** | Enterprise | Phone agents, compliance | Enterprise only | Custom |
| **Retell AI** | Startups | Fast prototyping | Limited customization | $0.07/min |
| **Play.ht** | Content | Voice cloning | Not real-time focused | $0.025/min |

### Tier 3: Infrastructure (Building Blocks)

| Player | Focus | Why It Matters |
|--------|-------|----------------|
| **LiveKit** | Open-source WebRTC | Could self-host voice infra |
| **Daily.co** | WebRTC APIs | Browser voice without Twilio |
| **Twilio** | Telephony | Mature, reliable, expensive |

### Key Insight

**Single-agent is crowded. Multi-agent voice is empty.**

Everyone's building: "Call this number, talk to an AI agent."
No one's building: "Multiple AI agents coordinating in real-time across voice and text."

---

## 2. Market Gaps

### Gap 1: Multi-Agent Voice Orchestration
- Vapi, Bland, Retell = single agent per call
- No one handles: "Route to specialist agent mid-call" or "Background agent monitoring for keywords"

### Gap 2: Hybrid Voice + Text Coordination
- Voice agents exist. Text agents exist.
- Seamless handoff between voice call and text follow-up is manual

### Gap 3: Voice Agent Memory
- Most platforms are stateless per call
- No one tracks: "This caller spoke with us 3 times about X"

### Gap 4: Developer-Accessible Multi-Modal
- OpenAI Realtime is closest, but expensive and locked to GPT
- No open-stack multi-modal voice agents

---

## 3. Our Positioning

### What We're Building
A **voice agent coordination layer** on top of OpenClaw that enables:
- Multi-agent voice workflows (route, escalate, parallel)
- Persistent caller memory across sessions
- Hybrid voice/text handoffs
- Developer-accessible (not enterprise sales-gated)

### What We're NOT Building
- A new voice AI platform (use OpenAI/ElevenLabs/Deepgram)
- A call center product (Vapi/Bland own that)
- A consumer voice assistant (Apple/Google/Amazon)

### Positioning Statement
> "OpenClaw for voice: Multi-agent coordination for real-time voice workflows."

---

## 4. Differentiation Opportunities

### Achievable Now (MVP)

| Differentiator | Why It's Defensible |
|----------------|---------------------|
| **Multi-agent routing** | OpenClaw already does this for text — extend to voice |
| **Persistent memory** | Memory tools + session state already exist |
| **Hybrid handoffs** | Voice → text escalation with context preserved |
| **Open stack** | Not locked to one provider (Deepgram/OpenAI/ElevenLabs) |

### Achievable Later (v2)

| Differentiator | Effort |
|----------------|--------|
| **Real-time agent switching** | Mid-call routing to specialist agent |
| **Parallel agent monitoring** | Background agent listening for triggers |
| **Voice-to-voice transfer** | Hand off between voice agents seamlessly |
| **Custom wake words per agent** | "Hey Jarvis" vs "Hey Dobby" |

---

## 5. Recommended Stack (from Chewie's Research)

```
┌─────────────────────────────────────────────────┐
│                   OpenClaw Gateway              │
├─────────────────────────────────────────────────┤
│  Voice Wake    │  Talk Mode   │  Voice Call    │
│  (Wake words)  │  (Streaming) │  (Telephony)   │
├─────────────────────────────────────────────────┤
│  STT: Deepgram nova-3 (~300ms, $0.0043/min)    │
│  TTS: ElevenLabs eleven_v3 (streaming)          │
│  LLM: Claude (existing OpenClaw integration)    │
│  Telephony: Twilio (mature, reliable)           │
└─────────────────────────────────────────────────┘
```

### Why This Stack

| Choice | Rationale |
|--------|-----------|
| **Deepgram** | Fastest STT (300ms), cheapest, good quality |
| **ElevenLabs** | Best voice quality, streaming, already in OpenClaw |
| **Twilio** | Most mature telephony, OpenClaw plugin exists |
| **Claude** | Already integrated, strong reasoning |

### Missing Piece: WebRTC
Browser-based voice calls need WebRTC. Options:
1. **Daily.co** — Clean WebRTC API, ~$0.004/min
2. **LiveKit** — Open-source, self-hostable
3. **Twilio Browser SDK** — Works but overkill

**Recommendation:** Start with Twilio telephony, add Daily.co for browser later.

---

## 6. Scale Risks (100+ Concurrent Calls)

### Risk 1: Latency Degradation
| Component | Latency Target | Risk at Scale |
|-----------|----------------|---------------|
| STT | <300ms | Low (Deepgram scales) |
| LLM | <1s | Medium (Claude can queue) |
| TTS | <500ms | Low (ElevenLabs streams) |
| Gateway | <50ms | High (single process) |

**Mitigation:** OpenClaw Gateway is single-process. At 100+ concurrent, need horizontal scaling or queue-based architecture.

### Risk 2: Cost Explosion
| Component | Per-Min Cost | 100 concurrent × 10 min |
|-----------|--------------|-------------------------|
| Deepgram | $0.0043 | $4.30 |
| ElevenLabs | $0.30/1k chars (~$0.15/min) | $150 |
| Claude | ~$0.05/call | $5 |
| Twilio | $0.013/min | $13 |
| **Total** | ~$0.22/min | **$172.30** |

At scale, ElevenLabs dominates cost. Consider:
- OpenAI TTS ($0.015/min) as fallback
- Edge TTS for non-critical paths
- Caching common responses

### Risk 3: State Management
- 100 concurrent calls = 100 active sessions
- Memory per session: ~10KB (history) + model context
- Risk: Memory exhaustion, state sync failures

**Mitigation:** Session pruning, Redis-backed state, configurable context limits.

### Risk 4: Failure Cascades
- One provider down = all calls affected
- Twilio outage = no telephony

**Mitigation:** Multi-provider fallback (Twilio → Telnyx → Plivo), graceful degradation.

---

## 7. MVP Feature Set

### Phase 1: Foundation (Week 1-2)
1. **Single-agent voice call** — Inbound/outbound via Twilio
2. **Deepgram STT** — Replace default transcription
3. **ElevenLabs streaming** — Already configured
4. **Call session logging** — Who called, what happened, outcomes

### Phase 2: Multi-Agent (Week 3-4)
5. **Agent routing rules** — "Sales calls → Sales Agent"
6. **Mid-call escalation** — "Transfer to specialist" command
7. **Hybrid handoff** — Voice call ends, text follow-up with context

### Phase 3: Memory (Week 5-6)
8. **Caller recognition** — "This number called before"
9. **Cross-session memory** — "Last time you asked about X"
10. **Summary generation** — Post-call brief for agents

### Not MVP
- Real-time agent switching (complex)
- WebRTC browser calls (second channel)
- Custom wake words per agent (nice-to-have)
- Emotion detection (Hume integration later)

---

## 8. Strategic Recommendations

### 1. Don't Compete on Voice Quality
ElevenLabs and OpenAI own voice quality. Use their APIs. Compete on **coordination**.

### 2. Own Multi-Agent Voice
This is the whitespace. Vapi, Bland, Retell — all single-agent. We can be first to multi-agent voice.

### 3. Start with Telephony, Add WebRTC Later
Twilio telephony is proven and OpenClaw has a plugin. Browser calls are harder and less differentiated.

### 4. Watch Your Costs
ElevenLabs is expensive at scale. Budget for ~$0.20/min blended cost. Plan fallbacks.

### 5. Build Memory Early
Stateful voice agents are rare. "I remember you" is a differentiator that compounds.

---

## 9. Go/No-Go Criteria

### Go ✅
- [x] Platform exists (OpenClaw)
- [x] Voice infrastructure ready (Twilio, ElevenLabs, Deepgram)
- [x] Multi-agent architecture works for text
- [ ] Single-agent voice call works end-to-end
- [ ] Cost model is sustainable

### No-Go ❌
- Gateway can't handle 10 concurrent without major refactor
- Latency exceeds 3s round-trip
- Cost exceeds $0.50/min blended

---

## Conclusion

**The opportunity is real.** Voice agents are hot. Multi-agent voice is underserved.

**The path is clear:**
1. Prove single-agent voice on OpenClaw
2. Add multi-agent routing (our differentiator)
3. Build memory layer (moat)
4. Scale carefully (costs compound fast)

**The risk is cost.** At $0.20/min, 1000 hours/month = $12,000. Plan accordingly.

The enemy's gate is down. The undefended position is multi-agent voice coordination.

---

*Strategic analysis complete. Ready for build phase.*
