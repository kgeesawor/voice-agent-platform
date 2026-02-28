# Voice Agent Platform — Final Stack Decisions

**Status:** APPROVED  
**Date:** 2026-02-27  
**Architect:** Jarvis  
**Bead:** CL-mks.5

---

## Final Technology Stack

| Layer | Component | Selection | License | Rationale |
|-------|-----------|-----------|---------|-----------|
| **Framework** | Agent Orchestration | **LiveKit Agents** | Apache 2.0 | 9.5k ⭐, MCP support, SIP native, very active |
| **VAD** | Voice Activity Detection | **Silero VAD** | MIT | <20ms, industry standard |
| **STT** | Speech-to-Text | **Sherpa-ONNX** | MIT | 10.5k ⭐, runs on CPU/Pi, streaming |
| **LLM** | Language Model | **Llama 3.2 3B** | Meta | <500ms TTFT, fits on A10G |
| **LLM Serving** | Inference Server | **vLLM** | Apache 2.0 | Best throughput, streaming |
| **TTS** | Text-to-Speech | **OHF-Voice/piper1-gpl** | MIT | Active fork of archived Piper |
| **Telephony** | PSTN/SIP | **Jambonz + FreeSWITCH** | MIT/MPL | Open source Twilio alternative |
| **WebRTC** | Browser Voice | **LiveKit** (built-in) | Apache 2.0 | Part of LiveKit Agents |
| **Event Bus** | Real-time Messaging | **Redis Streams** | BSD | Low latency, simple |
| **Hot State** | Session Cache | **Redis** | BSD | <5ms lookups |
| **Persistence** | Database | **PostgreSQL + pgvector** | PostgreSQL | Semantic search, ACID |
| **Recordings** | Object Storage | **S3-compatible** | — | MinIO or AWS |

---

## ⚠️ DO NOT USE (Abandoned/Archived)

| Project | Status | Replacement |
|---------|--------|-------------|
| **Piper** (rhasspy/piper) | ARCHIVED Oct 2025 | OHF-Voice/piper1-gpl |
| **Coqui TTS** | ABANDONED Aug 2024 | Fish Speech, Chatterbox |
| **NanoClaw** | Text-only | OpenClaw |

---

## Latency Budget

| Stage | Target | Selection | Achievable |
|-------|--------|-----------|------------|
| VAD | <20ms | Silero VAD | ✅ <20ms |
| STT | <200ms | Sherpa-ONNX | ✅ 100-200ms |
| LLM (TTFT) | <500ms | Llama 3.2 3B | ✅ 200-500ms |
| TTS | <200ms | Piper1-GPL | ✅ 100-200ms |
| Network | <200ms | — | ✅ 100-200ms |
| **Total** | **<1500ms** | — | **<1200ms** ✅ |

---

## Hardware Requirements

### MVP (10-50 concurrent calls)
- 1x A10G (24GB): STT + LLM + TTS (can all fit)
- 8 CPU cores for Piper TTS fallback
- 16GB RAM for Redis + services
- **Estimated cost:** $2-4/hr (Hetzner)

### Production (100+ concurrent calls)
- 2x A10G or 1x A100 for voice pipeline
- Redis cluster (3 nodes)
- PostgreSQL primary + replica
- **Estimated cost:** $8-15/hr

---

## Architecture Decisions Summary

### ADR-001: Voice Pipeline ✅
- Sherpa-ONNX (STT) + Piper1-GPL (TTS) + Llama 3.2 3B (LLM)
- <1200ms end-to-end latency

### ADR-002: Telephony ✅
- Jambonz for PSTN (MIT, built on FreeSWITCH)
- LiveKit for WebRTC (Apache 2.0)

### ADR-003: Agent Architecture ✅
- Voice as OpenClaw channel
- LiveKit Agents as framework
- Coordinator + Specialist pattern

### ADR-004: Real-time Infrastructure (In Progress)
- Redis Streams for event bus
- WebSocket for supervisor dashboard
- Horizontal scaling via stateless gateways

---

## Open Source Compliance

All components are 100% open source:
- MIT: Silero VAD, Sherpa-ONNX, Piper1-GPL, Jambonz
- Apache 2.0: LiveKit, vLLM
- Meta License: Llama 3.2 (commercial use allowed)
- MPL 1.1: FreeSWITCH

**No proprietary APIs required.**

---

## Next Steps

1. ✅ Stack decisions finalized
2. ⏳ ADR-004 (in progress)
3. ⏳ C4 diagrams (in progress)
4. ⏳ Interface contracts (in progress)
5. → Hand off to Chewie for CL-mks.1 (Voice Pipeline implementation)
