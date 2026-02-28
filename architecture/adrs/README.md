# Architecture Decision Records

**Project:** Voice Agent Platform (CL-mks)  
**Architect:** Jarvis

## ADR Index

| ID | Title | Status | Date |
|----|-------|--------|------|
| [ADR-001](./ADR-001-voice-pipeline.md) | Voice Pipeline Architecture | **Accepted** | 2026-02-27 |
| [ADR-002](./ADR-002-telephony-infrastructure.md) | Telephony Infrastructure | **Accepted** | 2026-02-27 |
| [ADR-003](./ADR-003-agent-architecture.md) | Agent Architecture (OpenClaw) | **Accepted** | 2026-02-27 |
| [ADR-004](./ADR-004-realtime-infrastructure.md) | Real-time Infrastructure | **Accepted** | 2026-02-27 |

## Key Decisions Summary

### ADR-001: Voice Pipeline
- **STT:** faster-whisper (MIT) with Silero VAD
- **TTS:** Piper for MVP, StyleTTS2 for production
- **LLM:** Llama 3.1 8B via vLLM (MVP), 70B for production
- **Total latency:** 450-800ms (MVP), 650-1250ms (production)

### ADR-002: Telephony
- **PSTN:** Jambonz (MIT) on FreeSWITCH
- **WebRTC:** LiveKit (Apache 2.0) for browser voice
- **SIP Trunk:** Telnyx or SignalWire recommended

### ADR-003: Agent Architecture
- **Approach:** Voice as OpenClaw channel (not separate runtime)
- **Agents:** Coordinator + Specialists (Scheduler, Negotiator, etc.)
- **Pattern:** Streaming responses with sentence-boundary chunking
- **Supervision:** Real-time events + intervention capabilities

## Additional Architecture Docs

- **[c4-diagrams.md](../c4-diagrams.md)** — C4 diagrams (system context, containers, components)
- **[interface-contracts.md](../interface-contracts.md)** — TypeScript interfaces for all component boundaries
- **[STACK-DECISIONS.md](../STACK-DECISIONS.md)** — Final technology stack decisions

## Pending

- Security review (PII handling, recording consent) — assign to Tron

## Review Status

All ADRs **ACCEPTED** on 2026-02-27. CL-mks.1 (implementation) unblocked.
