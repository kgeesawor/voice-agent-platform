# Voice Agent Coordination System - Architecture Overview

**Beads ID:** CL-mks  
**Author:** Chewie (Backend)  
**Status:** Draft  
**Last Updated:** 2026-02-27

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENT LAYER                             │
├─────────────────────────────────────────────────────────────────┤
│  Web App (React)  │  Mobile (React Native)  │  Phone (Telephony)│
│  - Voice capture  │  - Voice capture        │  - PSTN/SIP       │
│  - Text chat      │  - Text chat            │  - IVR integration│
│  - Dashboard      │  - Push notifications   │                   │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                     GATEWAY LAYER (OpenClaw/NanoClaw)           │
├─────────────────────────────────────────────────────────────────┤
│  Session Manager  │  Voice Pipeline       │  Message Router     │
│  - Auth/identity  │  - STT (streaming)    │  - Task dispatch    │
│  - Rate limiting  │  - TTS (low latency)  │  - Agent selection  │
│  - Load balancing │  - VAD               │  - Handoff mgmt     │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      AGENT LAYER                                │
├─────────────────────────────────────────────────────────────────┤
│  Coordinator Agent     │  Specialist Agents    │  Human Escalation│
│  - Intent detection    │  - Booking agent      │  - Supervisor UI  │
│  - Context management  │  - Scheduling agent   │  - Intervention   │
│  - Multi-turn memory   │  - Information agent  │  - Audit trail    │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                       DATA LAYER                                │
├─────────────────────────────────────────────────────────────────┤
│  Conversation Store   │  Knowledge Base      │  Audit Log        │
│  - Session history    │  - Business data     │  - All actions    │
│  - Memory vectors     │  - Constraints       │  - Recordings     │
│  - User preferences   │  - Schedules/avail   │  - Compliance     │
└─────────────────────────────────────────────────────────────────┘
```

## Core Components

### 1. Voice Pipeline

**Requirements:**
- Sub-200ms latency for natural conversation
- Streaming STT (no waiting for full utterance)
- Interruptible TTS (barge-in support)

**Technology Options:**
| Component | Options | Latency | Cost |
|-----------|---------|---------|------|
| STT | Deepgram, Whisper API | 100-300ms | $0.0043-0.006/min |
| TTS | ElevenLabs, Play.ht | 200-500ms | $0.15-0.30/1k chars |
| VAD | Silero, WebRTC built-in | <50ms | Free |

### 2. Session Management

```typescript
interface VoiceSession {
  id: string;
  userId: string;
  channelType: 'web' | 'mobile' | 'phone';
  startedAt: Date;
  currentAgent: AgentId;
  conversationHistory: Message[];
  activeConstraints: Constraint[];
  coordinationState: CoordinationState;
}
```

### 3. Agent Coordination

**Multi-Agent Patterns:**
- **Router Pattern:** Central coordinator routes to specialists
- **Handoff Protocol:** Seamless transfer with context
- **Parallel Execution:** Multiple agents work simultaneously
- **Human-in-Loop:** Escalation and oversight

### 4. Constraint Management

For complex tasks like booking/scheduling:
```typescript
interface Constraint {
  type: 'availability' | 'preference' | 'rule' | 'dependency';
  priority: number;
  expression: string; // e.g., "ship.capacity >= booking.passengers"
  source: 'user' | 'system' | 'business';
}
```

## Scalability Architecture

**Target: 100+ concurrent calls**

```
┌─────────────────────────────────────────────────────────────────┐
│                      LOAD BALANCER                              │
│              (Geographic / Latency-based routing)               │
└─────────────────────────────────────────────────────────────────┘
                              │
              ┌───────────────┼───────────────┐
              ▼               ▼               ▼
        ┌─────────┐     ┌─────────┐     ┌─────────┐
        │ Gateway │     │ Gateway │     │ Gateway │
        │ Pod 1   │     │ Pod 2   │     │ Pod N   │
        └─────────┘     └─────────┘     └─────────┘
              │               │               │
              └───────────────┼───────────────┘
                              ▼
                    ┌─────────────────┐
                    │  Redis Cluster  │
                    │  (Session State)│
                    └─────────────────┘
                              │
                              ▼
                    ┌─────────────────┐
                    │  PostgreSQL     │
                    │  (Persistent)   │
                    └─────────────────┘
```

**Key Scaling Strategies:**
1. **Stateless gateways** - Session state in Redis
2. **Connection pooling** - Efficient LLM API usage
3. **Voice processing offload** - Dedicated media servers
4. **Async job queues** - Non-blocking task processing

## Security & Privacy

1. **Voice Data:** Encrypted at rest and in transit
2. **Recordings:** Consent-based, configurable retention
3. **PII Handling:** Tokenization, access controls
4. **Audit Trail:** Immutable log of all actions

## Next Steps

- [ ] Research: OpenClaw/NanoClaw real-time capabilities
- [ ] Research: Voice infrastructure options
- [ ] Design: UX patterns for oversight dashboard
- [ ] Define: MVP scope and demo scenario
- [ ] Architecture: Detailed component designs
