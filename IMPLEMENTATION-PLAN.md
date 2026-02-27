# Voice Agent MVP — Implementation Plan

**Bead:** CL-mks  
**Author:** Chewie (Backend)  
**Status:** DRAFT  
**Last Updated:** 2026-02-27

---

## Executive Summary

Build a **shift scheduling voice agent** that makes outbound calls, fills shifts autonomously, and escalates to human supervisors when needed. This document is the concrete build plan.

**Stack Decision:**
| Component | Choice | Rationale |
|-----------|--------|-----------|
| Agent Framework | **OpenClaw** | Only option with native voice (NanoClaw = text-only) |
| Telephony | **Twilio** | Mature, Media Streams for real-time audio |
| STT | **Deepgram nova-3** | Lowest latency (~100-200ms), purpose-built for voice agents |
| TTS | **ElevenLabs eleven_v3** | Best quality, streaming, OpenClaw native integration |
| LLM | **Claude 3.5 Sonnet** | Fast, good for conversation |
| Dashboard | **React + WebSocket** | Real-time updates |
| Database | **PostgreSQL + Redis** | Per Yoda's architecture |

**Timeline:** 3 weeks to MVP demo

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              SUPERVISOR UI                                   │
│  ┌────────────────────────────────────────────────────────────────────────┐ │
│  │  React Dashboard                                                        │ │
│  │  - Active calls grid (status, transcript, alerts)                      │ │
│  │  - Intervention controls (listen, takeover, instruct)                  │ │
│  │  - Task queue (pending, in-progress, completed)                        │ │
│  └────────────────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────────────┘
                                     │
                                     │ WebSocket (real-time updates)
                                     ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                           COORDINATION SERVICE                              │
│  ┌─────────────────────┐   ┌─────────────────────┐   ┌──────────────────┐  │
│  │   Task Manager      │   │   Call Orchestrator │   │   Event Bus      │  │
│  │   - Create tasks    │   │   - Spawn agents    │   │   - Redis PubSub │  │
│  │   - Assign workers  │   │   - Track calls     │   │   - WS broadcast │  │
│  │   - Handle results  │   │   - Route events    │   │   - Alerts       │  │
│  └─────────────────────┘   └─────────────────────┘   └──────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────┘
                                     │
                                     │ Sessions / Sub-agents
                                     ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                         OPENCLAW GATEWAY                                     │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │  Voice Call Plugin (Twilio)                                           │   │
│  │  - Outbound calls via Twilio Programmable Voice                      │   │
│  │  - Media Streams for real-time audio                                 │   │
│  │  - Bidirectional audio streaming                                      │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │  Scheduling Agent (Claude 3.5 Sonnet)                                │   │
│  │  - SOUL.md: Shift scheduling persona                                 │   │
│  │  - TOOLS.md: Confirm shift, decline, escalate                       │   │
│  │  - Memory: Worker preferences, past interactions                     │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────┘
                                     │
                                     │ Twilio Media Streams
                                     ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                           VOICE PIPELINE                                     │
│  ┌────────────────┐   ┌────────────────┐   ┌────────────────┐              │
│  │  Deepgram STT  │──▶│  LLM (Claude)  │──▶│  ElevenLabs    │              │
│  │  (streaming)   │   │  (streaming)   │   │  TTS (stream)  │              │
│  └────────────────┘   └────────────────┘   └────────────────┘              │
│         ▲                                           │                       │
│         │              Audio Pipeline               ▼                       │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │  Twilio Media Streams (mulaw 8kHz bidirectional WebSocket)           │  │
│  └──────────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────┘
                                     │
                                     │ PSTN
                                     ▼
                              ┌──────────────┐
                              │   Worker's   │
                              │    Phone     │
                              └──────────────┘
```

---

## Implementation Phases

### Phase 1: Core Voice Pipeline (Week 1)

**Goal:** Make a single outbound call, have a conversation, log the result.

#### Day 1-2: OpenClaw Voice Call Setup

1. **Configure OpenClaw with Twilio:**
   ```json5
   // ~/.openclaw/openclaw.json
   {
     voiceCall: {
       provider: "twilio",
       accountSid: "TWILIO_ACCOUNT_SID",
       authToken: "TWILIO_AUTH_TOKEN",
       fromNumber: "+1234567890",
       tts: {
         provider: "elevenlabs",
         voiceId: "YOUR_VOICE_ID",
         modelId: "eleven_v3"
       },
       stt: {
         provider: "deepgram",
         model: "nova-3"
       }
     }
   }
   ```

2. **Create the Scheduling Agent:**
   ```
   ~/clawd/agents/scheduler/
   ├── SOUL.md         # Persona: professional, friendly scheduler
   ├── TOOLS.md        # Available actions
   ├── AGENTS.md       # Coordination rules
   └── skills/
       └── shift-scheduling/
           ├── SKILL.md
           └── templates/
               ├── intro.md
               ├── offer-shift.md
               ├── handle-yes.md
               ├── handle-no.md
               └── escalate.md
   ```

3. **Scheduler SOUL.md:**
   ```markdown
   # Shift Scheduling Agent

   You are a professional scheduling assistant for [Company].

   ## Voice Persona
   - Friendly but efficient
   - Clear and concise
   - Empathetic when workers decline
   - Never pushy or argumentative

   ## Call Flow
   1. Greet by name: "Hi [Name], this is the scheduling system calling from [Company]."
   2. State purpose: "We have an open shift on [Date] from [Time] to [Time]."
   3. Ask availability: "Would you be available to work this shift?"
   4. Handle response:
      - YES → Confirm, thank, end call
      - NO → Thank them, end gracefully
      - MAYBE/QUESTION → Answer if simple, escalate if complex

   ## Escalation Triggers
   - Questions about pay, overtime, special circumstances
   - Emotional responses (frustration, complaints)
   - Requests to speak to a human
   - Anything you're unsure about
   ```

#### Day 3-4: Twilio Media Streams Integration

**The critical piece:** Twilio Media Streams sends bidirectional audio over WebSocket.

```typescript
// voice-pipeline/src/twilio-handler.ts
import WebSocket from 'ws';
import { DeepgramClient } from '@deepgram/sdk';
import { ElevenLabsClient } from 'elevenlabs';

interface CallSession {
  callSid: string;
  workerName: string;
  shiftDetails: ShiftDetails;
  transcript: TranscriptEntry[];
  status: 'ringing' | 'connected' | 'ended';
}

export class VoicePipeline {
  private deepgram: DeepgramClient;
  private elevenlabs: ElevenLabsClient;
  private sessions: Map<string, CallSession> = new Map();

  async handleMediaStream(ws: WebSocket, callSid: string) {
    const session = this.sessions.get(callSid);
    
    // Deepgram streaming STT
    const dgSocket = await this.deepgram.listen.live({
      model: 'nova-3',
      encoding: 'mulaw',
      sample_rate: 8000,
      channels: 1,
      interim_results: true,
      utterance_end_ms: 1000
    });

    dgSocket.on('Results', async (data) => {
      const transcript = data.channel.alternatives[0].transcript;
      if (data.is_final && transcript) {
        // User said something → send to LLM
        const response = await this.getAgentResponse(session, transcript);
        
        // Stream TTS back to caller
        await this.streamTTS(ws, response);
      }
    });

    ws.on('message', (data) => {
      const msg = JSON.parse(data.toString());
      if (msg.event === 'media') {
        // Forward audio to Deepgram
        dgSocket.send(Buffer.from(msg.media.payload, 'base64'));
      }
    });
  }

  private async streamTTS(ws: WebSocket, text: string) {
    const audioStream = await this.elevenlabs.textToSpeech.stream({
      voice_id: 'YOUR_VOICE_ID',
      text,
      model_id: 'eleven_v3',
      output_format: 'ulaw_8000'
    });

    for await (const chunk of audioStream) {
      ws.send(JSON.stringify({
        event: 'media',
        streamSid: this.streamSid,
        media: { payload: chunk.toString('base64') }
      }));
    }
  }
}
```

#### Day 5: End-to-End Test

- Initiate call via OpenClaw CLI or API
- Complete a full conversation
- Verify transcript logging
- Test escalation trigger

---

### Phase 2: Coordination Service (Week 2)

**Goal:** Manage multiple calls, queue tasks, handle results.

#### Task Manager Service

```typescript
// coordination/src/task-manager.ts
interface Task {
  id: string;
  type: 'fill_shift';
  shift: {
    date: string;
    startTime: string;
    endTime: string;
    role: string;
  };
  candidates: Worker[];
  currentCandidate: number;
  status: 'pending' | 'calling' | 'filled' | 'escalated' | 'failed';
  calls: CallRecord[];
}

export class TaskManager {
  private tasks: Map<string, Task> = new Map();
  private eventBus: EventBus;

  async createTask(shift: Shift, candidates: Worker[]): Promise<Task> {
    const task: Task = {
      id: generateId(),
      type: 'fill_shift',
      shift,
      candidates,
      currentCandidate: 0,
      status: 'pending',
      calls: []
    };
    
    this.tasks.set(task.id, task);
    await this.startCalling(task);
    return task;
  }

  private async startCalling(task: Task) {
    while (task.currentCandidate < task.candidates.length) {
      const worker = task.candidates[task.currentCandidate];
      task.status = 'calling';
      
      const result = await this.makeCall(worker, task.shift);
      task.calls.push(result);
      
      if (result.outcome === 'accepted') {
        task.status = 'filled';
        this.eventBus.emit('task:filled', task);
        return;
      }
      
      if (result.outcome === 'escalated') {
        task.status = 'escalated';
        this.eventBus.emit('task:escalated', task);
        return; // Wait for human
      }
      
      task.currentCandidate++;
    }
    
    task.status = 'failed';
    this.eventBus.emit('task:failed', task);
  }
}
```

#### Event Bus (Redis PubSub)

```typescript
// coordination/src/event-bus.ts
import Redis from 'ioredis';

export class EventBus {
  private pub: Redis;
  private sub: Redis;

  emit(event: string, data: any) {
    this.pub.publish('voice-agent:events', JSON.stringify({ event, data }));
  }

  subscribe(handler: (event: string, data: any) => void) {
    this.sub.subscribe('voice-agent:events');
    this.sub.on('message', (_, message) => {
      const { event, data } = JSON.parse(message);
      handler(event, data);
    });
  }
}
```

---

### Phase 3: Supervisor Dashboard (Week 3)

**Goal:** Real-time visibility and intervention capabilities.

#### Dashboard Components

```
dashboard/
├── src/
│   ├── components/
│   │   ├── ActiveCallsGrid.tsx      # All current calls
│   │   ├── CallCard.tsx             # Single call status + transcript
│   │   ├── TranscriptViewer.tsx     # Real-time scrolling transcript
│   │   ├── InterventionPanel.tsx    # Listen, takeover, instruct
│   │   └── TaskQueue.tsx            # Pending/completed tasks
│   ├── hooks/
│   │   └── useWebSocket.ts          # Real-time updates
│   └── App.tsx
```

#### Real-time WebSocket Protocol

```typescript
// Dashboard receives:
{ type: 'call:started', callSid, worker, task }
{ type: 'call:transcript', callSid, speaker: 'agent'|'worker', text }
{ type: 'call:escalated', callSid, reason }
{ type: 'call:ended', callSid, outcome }
{ type: 'task:filled', taskId, worker }

// Dashboard sends:
{ type: 'intervention:listen', callSid }      // Start listening
{ type: 'intervention:takeover', callSid }    // Human takes call
{ type: 'intervention:instruct', callSid, instruction }  // Send instruction to agent
```

#### Key UI Patterns (Per Luna's Design)

1. **Exception-Based Attention:** Calm grid, red alerts only for escalations
2. **5-Level Escalation:** Info → Heads-up → Action Suggested → Action Required → Critical
3. **Click to Expand:** Summary view, drill into call for transcript

---

## API Endpoints

```yaml
# Task Management
POST   /api/tasks                # Create shift-filling task
GET    /api/tasks                # List all tasks
GET    /api/tasks/:id            # Get task details
DELETE /api/tasks/:id            # Cancel task

# Call Control
GET    /api/calls                # List active calls
GET    /api/calls/:callSid       # Get call details + transcript
POST   /api/calls/:callSid/listen      # Start listening
POST   /api/calls/:callSid/takeover    # Human takeover
POST   /api/calls/:callSid/instruct    # Send instruction
POST   /api/calls/:callSid/hangup      # End call

# Webhook (Twilio)
POST   /webhooks/twilio/voice    # Call status updates
POST   /webhooks/twilio/media    # Media stream WebSocket upgrade
```

---

## File Structure

```
voice-agent-mvp/
├── agents/
│   └── scheduler/
│       ├── SOUL.md
│       ├── TOOLS.md
│       └── skills/shift-scheduling/
├── services/
│   ├── voice-pipeline/          # Twilio + STT + TTS
│   │   ├── src/
│   │   │   ├── index.ts
│   │   │   ├── twilio-handler.ts
│   │   │   ├── deepgram-stt.ts
│   │   │   └── elevenlabs-tts.ts
│   │   └── package.json
│   ├── coordination/            # Task manager + event bus
│   │   ├── src/
│   │   │   ├── index.ts
│   │   │   ├── task-manager.ts
│   │   │   ├── event-bus.ts
│   │   │   └── call-orchestrator.ts
│   │   └── package.json
│   └── dashboard-api/           # WebSocket + REST API
│       ├── src/
│       │   ├── index.ts
│       │   └── routes/
│       └── package.json
├── dashboard/                   # React frontend
│   ├── src/
│   └── package.json
├── docker-compose.yml
└── README.md
```

---

## Environment Variables

```bash
# Twilio
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
TWILIO_PHONE_NUMBER=

# Deepgram
DEEPGRAM_API_KEY=

# ElevenLabs
ELEVENLABS_API_KEY=
ELEVENLABS_VOICE_ID=

# Anthropic
ANTHROPIC_API_KEY=

# Database
DATABASE_URL=postgres://...
REDIS_URL=redis://...

# Server
PORT=3000
WS_PORT=3001
```

---

## Cost Estimate (Per Call)

| Component | Cost | Notes |
|-----------|------|-------|
| Twilio Voice | $0.014/min | Outbound US local |
| Twilio Media Streams | $0.0007/min | |
| Deepgram nova-3 | $0.0043/min | |
| ElevenLabs | ~$0.003/min | Varies by usage tier |
| Claude Sonnet | ~$0.002/min | Estimated token usage |
| **Total** | **~$0.024/min** | **$1.44/hour** |

For MVP demo (10 calls × 3 min avg): **~$0.72**

---

## Week-by-Week Deliverables

### Week 1
- [ ] OpenClaw configured with Twilio Voice Call plugin
- [ ] Scheduler agent with SOUL.md
- [ ] Single end-to-end call working
- [ ] Transcript logging to database

### Week 2
- [ ] Task Manager service
- [ ] Multi-call orchestration
- [ ] Event bus (Redis PubSub)
- [ ] Call queue with retry logic

### Week 3
- [ ] Supervisor dashboard (React)
- [ ] Real-time transcript updates
- [ ] Intervention controls (listen, takeover, instruct)
- [ ] Demo scenario polished

---

## Demo Script

**Scenario:** Fill Wednesday morning shift

1. Supervisor opens dashboard, sees 1 open shift
2. Clicks "Auto-fill" → Task created
3. Agent calls Worker #1 (Bob)
   - "Hi Bob, this is the scheduling system..."
   - Bob: "Sorry, I can't make Wednesday"
   - Agent: "No problem, thanks for letting me know. Goodbye!"
4. Agent calls Worker #2 (Sarah)
   - Sarah: "What's the pay rate for that shift?"
   - Agent: [Escalates] "Let me have someone call you back about that."
   - Dashboard shows **ESCALATED** alert
5. Supervisor clicks "Take Over"
   - Human continues call with Sarah
6. Agent calls Worker #3 (Mike)
   - Mike: "Yeah, I can do that."
   - Agent: "Great! I've confirmed you for Wednesday 6am-2pm. See you then!"
7. Dashboard shows shift **FILLED** by Mike

---

## Questions to Resolve

1. **OpenClaw Voice Call plugin status:** Is it production-ready or experimental?
2. **Media Streams latency:** Need to test real-world RTT
3. **Agent interruption:** How to handle when worker talks over agent?
4. **Pi integration:** Can we use Pi for the agent harness instead of native OpenClaw?

---

## Next Steps

1. Set up Twilio account and buy phone number
2. Configure OpenClaw with Voice Call plugin
3. Create scheduler agent skeleton
4. Build minimal voice pipeline test
5. Iterate based on real call testing
