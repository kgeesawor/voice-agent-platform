# ADR-003: Agent Architecture (OpenClaw Integration)

**Status:** Accepted (Updated per Research Synthesis)  
**Date:** 2026-02-27  
**Author:** Jarvis (Architect)  
**Deciders:** Kushal, Chewie  
**Bead:** CL-mks

## Context

The Voice Agent Platform needs AI agents that can:
- Handle real-time voice conversations
- Execute complex multi-step tasks (scheduling, booking, negotiation)
- Coordinate with each other (handoffs, parallel work)
- Be supervised by humans with intervention capability
- Maintain context across turns and sessions

OpenClaw is our existing agent runtime. This ADR defines how voice agents integrate with it.

## Decision Drivers

1. **Real-time:** <500ms response latency for voice
2. **Stateful:** Multi-turn context, memory across sessions
3. **Coordinated:** Multiple agents working on related tasks
4. **Supervisable:** Human dashboard sees everything, can intervene
5. **Reusable:** Leverage existing OpenClaw patterns (SOUL.md, tools)

## Options Considered

### Option A: Voice as OpenClaw Channel

Extend OpenClaw's channel abstraction to support voice:
```
Telegram → OpenClaw Gateway → Agent
Discord  → OpenClaw Gateway → Agent
Voice    → OpenClaw Gateway → Agent  ← NEW
```

**Pros:** Reuses existing infra, consistent patterns  
**Cons:** OpenClaw designed for async messaging, not streaming voice

### Option B: Separate Voice Runtime

Build standalone voice agent runtime, share tools/memory with OpenClaw:
```
OpenClaw Gateway (text channels)
    ↓
Shared: Tools, Memory, Skills
    ↑
Voice Runtime (dedicated)
```

**Pros:** Optimized for real-time  
**Cons:** Code duplication, divergent patterns

### Option C: Hybrid with NanoClaw

Use NanoClaw (lightweight OpenClaw) for voice agents:
```
OpenClaw (full fleet, text channels)
    ↓
NanoClaw (embedded, voice-optimized)
    ↓
Shared: Memory vectors, tool definitions
```

**Pros:** Best of both — OpenClaw patterns, real-time optimized  
**Cons:** NanoClaw is less mature

## Decision

### Option A: Voice as OpenClaw Channel (with streaming extensions)

```
┌─────────────────────────────────────────────────────────────────┐
│                    VOICE GATEWAY SERVICE                        │
├─────────────────────────────────────────────────────────────────┤
│  Audio Ingress    │  Voice Pipeline    │  Audio Egress         │
│  (Jambonz/LiveKit)│  (STT→LLM→TTS)     │  (back to caller)     │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ OpenClaw messages
                              │ (streaming variant)
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    OPENCLAW GATEWAY                             │
├─────────────────────────────────────────────────────────────────┤
│  Session Manager  │  Agent Router    │  Tool Executor          │
│  (voice sessions) │  (specialist     │  (booking, calendar,    │
│                   │   selection)     │   database, etc.)       │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    AGENT POOL                                   │
├─────────────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐            │
│  │ Coordinator │  │ Scheduler   │  │ Negotiator  │            │
│  │ Agent       │  │ Agent       │  │ Agent       │            │
│  │ (triage)    │  │ (booking)   │  │ (deals)     │            │
│  └─────────────┘  └─────────────┘  └─────────────┘            │
│                                                                 │
│  Each agent has: SOUL.md, TOOLS.md, voice-optimized prompts   │
└─────────────────────────────────────────────────────────────────┘
```

**Why this approach:**
1. Reuses OpenClaw's mature patterns (SOUL.md, tools, memory)
2. Voice gateway is a specialized frontend, not a separate system
3. Agents don't know/care if input is voice or text
4. Supervision tools (dashboard) work for both modalities

### Voice Channel Implementation

```typescript
// New channel type in OpenClaw
interface VoiceChannel extends Channel {
  type: 'voice';
  
  // Voice-specific settings
  config: {
    sttModel: 'faster-whisper-large-v3';
    ttsVoice: 'en_US-amy-medium';
    vadSensitivity: 0.5;
    maxTurnDuration: 30;  // seconds
    interruptible: true;
  };
  
  // Streaming message delivery
  sendStreaming(message: AsyncIterator<string>): Promise<void>;
  
  // Barge-in handling
  onInterrupt(handler: (partialResponse: string) => void): void;
}
```

### Agent Pool Design

```yaml
# voice-agents/coordinator/SOUL.md
name: Voice Coordinator
role: Triage incoming calls, route to specialists

personality: |
  Warm, efficient, professional. Get to the point quickly.
  Voice conversations don't tolerate rambling.

voice_guidelines: |
  - Keep responses under 20 words when possible
  - Use conversational contractions (I'll, we're, that's)
  - Acknowledge before long operations ("Let me check that for you...")
  - Confirm understanding before transferring

tools:
  - route_to_specialist
  - lookup_customer
  - check_availability
  - escalate_to_human
```

```yaml
# voice-agents/scheduler/SOUL.md
name: Scheduling Agent
role: Book appointments, check availability, manage calendars

personality: |
  Patient, detail-oriented, thorough.
  Reads back dates/times to confirm.

voice_guidelines: |
  - Always confirm dates in full ("Tuesday, March 4th at 2 PM")
  - Offer alternatives if first choice unavailable
  - Summarize booking before confirming
  - Spell out confirmation numbers slowly

tools:
  - check_calendar
  - create_booking
  - modify_booking
  - cancel_booking
  - send_confirmation_sms
```

### Streaming Response Pattern

```typescript
// Voice-optimized LLM streaming
async function* streamVoiceResponse(
  agent: Agent,
  transcript: string,
  context: VoiceContext
): AsyncIterator<TTSChunk> {
  // 1. Stream LLM tokens
  const llmStream = agent.generateStreaming(transcript, {
    maxTokens: 150,  // Keep responses short
    stopSequences: ['\n', '.'],  // Sentence boundaries for TTS chunking
  });
  
  // 2. Buffer to sentence boundaries for natural TTS
  let buffer = '';
  for await (const token of llmStream) {
    buffer += token;
    
    // Flush at sentence boundaries
    if (buffer.match(/[.!?]\s*$/)) {
      yield await tts.synthesize(buffer);
      buffer = '';
    }
  }
  
  // 3. Flush remaining
  if (buffer.trim()) {
    yield await tts.synthesize(buffer);
  }
}
```

### Handoff Protocol

```typescript
interface AgentHandoff {
  fromAgent: string;
  toAgent: string;
  reason: 'specialization' | 'escalation' | 'completion';
  context: {
    conversationSummary: string;
    customerIntent: string;
    relevantData: Record<string, any>;
    emotionalState: 'calm' | 'frustrated' | 'urgent';
  };
  audioAnnouncement?: string;  // "Let me transfer you to our booking specialist..."
}

// Handoff with warm introduction
async function handoff(call: VoiceCall, handoff: AgentHandoff) {
  // 1. Announce transfer
  await call.speak(handoff.audioAnnouncement || 
    `I'm connecting you with ${handoff.toAgent}...`);
  
  // 2. Brief hold music (optional)
  await call.playHold({ maxDuration: 2000 });
  
  // 3. Load new agent with full context
  const newAgent = await agentPool.acquire(handoff.toAgent);
  await newAgent.injectContext(handoff.context);
  
  // 4. New agent greets with context awareness
  await call.speak(await newAgent.generateGreeting());
}
```

## Supervision Integration

### Dashboard Events

```typescript
// Real-time events streamed to supervisor dashboard
type SupervisorEvent = 
  | { type: 'call_started'; callId: string; agent: string; callee: string }
  | { type: 'transcript'; callId: string; role: 'user' | 'agent'; text: string }
  | { type: 'tool_invoked'; callId: string; tool: string; params: any }
  | { type: 'handoff'; callId: string; from: string; to: string }
  | { type: 'escalation_requested'; callId: string; reason: string }
  | { type: 'call_ended'; callId: string; outcome: string; duration: number };

// Supervisor can intervene
type SupervisorAction =
  | { action: 'whisper'; callId: string; message: string }  // Agent hears, caller doesn't
  | { action: 'takeover'; callId: string }  // Human takes the call
  | { action: 'terminate'; callId: string; reason: string }
  | { action: 'inject_context'; callId: string; context: string };
```

## Consequences

### Positive
- Agents work identically for voice/text (write once)
- Existing OpenClaw skills/tools reusable
- Supervision dashboard unified across modalities
- Memory/context shared between voice and text interactions

### Negative
- OpenClaw gateway needs streaming extensions
- Voice-specific prompt tuning required (brevity, pacing)
- Testing more complex (need audio fixtures)

### Neutral
- Agents need voice-specific `voice_guidelines` in SOUL.md
- May want separate agent pools for voice vs text (resource isolation)

## Related ADRs

- ADR-001: Voice Pipeline Architecture ✅
- ADR-002: Telephony Infrastructure ✅
- ADR-004: Real-time Infrastructure (pending)

## References

- OpenClaw architecture: https://docs.openclaw.ai
- Voice UX patterns: Google Conversation Design
- Multi-agent coordination: LangGraph, CrewAI patterns
