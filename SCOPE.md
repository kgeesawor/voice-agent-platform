# Voice Agent Coordination System — Full Scope

**Bead:** CL-mks  
**Constraint:** 100% Open Source  
**Author:** Chewie (Backend Lead)  
**Date:** 2026-02-27

---

## Vision

An open source platform for **real-time voice agent coordination** — where multiple AI agents make phone calls, coordinate complex tasks (scheduling, booking, negotiations), and humans supervise with full visibility and intervention capability.

**Tagline:** *"50 agents calling. One human watching."*

---

## 1. System Overview

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                              SUPERVISOR LAYER                                    │
│  ┌────────────────────────────────────────────────────────────────────────────┐ │
│  │  Web Dashboard (React/Next.js)                                              │ │
│  │  - Mission Control: grid of all active calls                               │ │
│  │  - Exception-based attention (calm unless intervention needed)             │ │
│  │  - Real-time transcripts, intervention controls                            │ │
│  │  - Task queue management                                                    │ │
│  └────────────────────────────────────────────────────────────────────────────┘ │
└───────────────────────────────────────────────────────────────────────────────────┘
                                       │
                                       │ WebSocket + REST API
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│                           COORDINATION LAYER                                     │
│  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────────────────┐  │
│  │  Task Manager    │  │  Call Router     │  │  Event Bus (Redis Streams)   │  │
│  │  - Create tasks  │  │  - Agent pool    │  │  - Real-time events          │  │
│  │  - Assign agents │  │  - Load balance  │  │  - Transcript streaming      │  │
│  │  - Track results │  │  - Failover      │  │  - Alert propagation         │  │
│  └──────────────────┘  └──────────────────┘  └──────────────────────────────┘  │
│                                                                                  │
│  ┌──────────────────────────────────────────────────────────────────────────┐   │
│  │  Memory Store (PostgreSQL + pgvector)                                     │   │
│  │  - Conversation history         - Worker preferences                     │   │
│  │  - Task state                   - Semantic search (RAG)                  │   │
│  └──────────────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────────┘
                                       │
                                       │ gRPC / HTTP
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│                            AGENT LAYER (OpenClaw)                                │
│  ┌──────────────────────────────────────────────────────────────────────────┐   │
│  │  Agent Pool (N instances)                                                 │   │
│  │  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌─────────────┐        │   │
│  │  │ Scheduler   │ │ Scheduler   │ │ Negotiator  │ │ Escalation  │        │   │
│  │  │ Agent #1    │ │ Agent #2    │ │ Agent       │ │ Handler     │        │   │
│  │  └─────────────┘ └─────────────┘ └─────────────┘ └─────────────┘        │   │
│  │  Each agent has: SOUL.md (persona), TOOLS.md (actions), Memory          │   │
│  └──────────────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────────┘
                                       │
                                       │ Audio Streams
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│                           VOICE PIPELINE LAYER                                   │
│  ┌────────────────┐  ┌────────────────┐  ┌────────────────────────────────┐    │
│  │  STT Engine    │  │  LLM Engine    │  │  TTS Engine                    │    │
│  │  (Whisper)     │──│  (Llama 3.1)   │──│  (Piper/XTTS)                  │    │
│  │  Apache 2.0    │  │  Meta License  │  │  MIT                           │    │
│  └────────────────┘  └────────────────┘  └────────────────────────────────┘    │
│                                                                                  │
│  ┌──────────────────────────────────────────────────────────────────────────┐   │
│  │  Audio Router (WebRTC / SIP)                                              │   │
│  │  - Browser: LiveKit (Apache 2.0) or Janus (GPLv3)                        │   │
│  │  - Phone: FreeSWITCH (MPL 1.1) or Asterisk (GPLv2)                       │   │
│  └──────────────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────────┘
                                       │
                                       │ SIP / PSTN
                                       ▼
                             ┌──────────────────┐
                             │   VoIP Provider  │
                             │   (SIP trunking) │
                             │   or WebRTC      │
                             └──────────────────┘
                                       │
                                       ▼
                              End User's Phone / Browser
```

---

## 2. Open Source Stack (Detailed)

### 2.1 Speech-to-Text (STT)

| Component | License | Latency | Quality | Hardware |
|-----------|---------|---------|---------|----------|
| **Whisper Large v3** | Apache 2.0 | 500-1000ms | Excellent | A10G / A100 |
| **faster-whisper** | MIT | 300-500ms | Excellent | A10G / A100 |
| **Whisper.cpp** | MIT | 400-800ms | Excellent | CPU (slow) or GPU |
| **Vosk** | Apache 2.0 | 100-200ms | Good | CPU |
| **whisper-streaming** | MIT | 200-400ms | Excellent | GPU |

**Recommendation:** `faster-whisper` with `large-v3` model on A10G GPU
- Real-time factor: ~0.1x (10x faster than real-time)
- Memory: ~10GB VRAM
- Streaming: Use VAD (Silero) + chunked inference

**Code:**
```python
# faster-whisper streaming setup
from faster_whisper import WhisperModel

model = WhisperModel("large-v3", device="cuda", compute_type="float16")

def transcribe_stream(audio_chunks):
    for chunk in audio_chunks:
        segments, _ = model.transcribe(chunk, beam_size=5)
        for segment in segments:
            yield segment.text
```

### 2.2 Text-to-Speech (TTS)

| Component | License | Latency | Quality | Hardware |
|-----------|---------|---------|---------|----------|
| **Piper** | MIT | 50-100ms | Good | CPU |
| **Coqui XTTS** | CPML | 200-500ms | Excellent | GPU |
| **StyleTTS2** | MIT | 100-200ms | Excellent | GPU |
| **Bark** | MIT | 1-2s | Very Good | GPU |
| **OpenVoice** | MIT | 300-500ms | Good | GPU |

**Recommendation:** 
- **MVP:** Piper (fast, CPU, good enough quality)
- **Production:** XTTS or StyleTTS2 (better quality, GPU required)

**Piper Setup:**
```bash
# Install
pip install piper-tts

# Run (streaming)
echo "Hello, this is the scheduling system." | \
  piper --model en_US-amy-medium --output-raw | \
  aplay -r 22050 -f S16_LE -t raw -
```

**XTTS Setup:**
```python
from TTS.api import TTS

tts = TTS("tts_models/multilingual/multi-dataset/xtts_v2", gpu=True)

def synthesize(text, speaker_wav="reference.wav"):
    return tts.tts_to_file(
        text=text,
        speaker_wav=speaker_wav,
        language="en",
        file_path="output.wav"
    )
```

### 2.3 Large Language Model (LLM)

| Component | License | Latency (TTFT) | Quality | Hardware |
|-----------|---------|----------------|---------|----------|
| **Llama 3.1 70B** | Meta | 200-500ms | Excellent | 2x A100 80GB |
| **Llama 3.1 8B** | Meta | 50-150ms | Good | 1x A10G |
| **Mistral 7B** | Apache 2.0 | 50-150ms | Good | 1x A10G |
| **Mixtral 8x7B** | Apache 2.0 | 100-300ms | Very Good | 2x A10G |
| **Qwen2 72B** | Apache 2.0 | 200-500ms | Excellent | 2x A100 80GB |

**Recommendation:** 
- **MVP:** Llama 3.1 8B (fast, fits on single GPU)
- **Production:** Llama 3.1 70B or Mixtral 8x7B

**Serving:** vLLM (Apache 2.0) or TGI (Apache 2.0)

```bash
# vLLM server
python -m vllm.entrypoints.openai.api_server \
  --model meta-llama/Meta-Llama-3.1-70B-Instruct \
  --tensor-parallel-size 2 \
  --port 8000
```

### 2.4 Telephony / WebRTC

| Component | License | Use Case |
|-----------|---------|----------|
| **FreeSWITCH** | MPL 1.1 | SIP/PSTN, full PBX |
| **Asterisk** | GPLv2 | SIP/PSTN, full PBX |
| **Jambonz** | MIT | Voice API (like Twilio) |
| **LiveKit** | Apache 2.0 | WebRTC, browser-based |
| **Janus** | GPLv3 | WebRTC gateway |

**Recommendation:**
- **Phone calls:** FreeSWITCH + Jambonz (open source Twilio alternative)
- **Browser calls:** LiveKit

**Jambonz (Open Source Twilio):**
```javascript
// Jambonz application
const handler = (req, res) => {
  res.json({
    verb: 'gather',
    input: ['speech'],
    actionHook: '/handle-speech',
    say: {
      text: 'Hi, this is the scheduling system. Are you available for Wednesday morning?'
    }
  });
};
```

### 2.5 Agent Framework

| Component | License | Voice Support |
|-----------|---------|---------------|
| **OpenClaw** | MIT | ✅ Native |
| **AutoGen** | MIT | ❌ Text only |
| **CrewAI** | MIT | ❌ Text only |
| **LangGraph** | MIT | ❌ Text only |

**Recommendation:** OpenClaw (already using, has voice plugins)

### 2.6 Database & Infrastructure

| Component | License | Purpose |
|-----------|---------|---------|
| **PostgreSQL** | PostgreSQL | Primary database |
| **pgvector** | PostgreSQL | Vector search (RAG) |
| **Redis** | BSD-3 | Cache, pub/sub, sessions |
| **MinIO** | AGPLv3 | Object storage (recordings) |
| **Kubernetes** | Apache 2.0 | Orchestration |

---

## 3. Hardware Requirements

### Minimum (Dev/Demo)
```
1x Server:
- CPU: 8+ cores
- RAM: 64GB
- GPU: 1x A10G (24GB) or RTX 4090 (24GB)
- Storage: 500GB SSD

Can run: Llama 8B + faster-whisper + Piper
Concurrent calls: 5-10
```

### Production (100+ Concurrent Calls)
```
Inference Cluster:
- 2x A100 80GB (LLM: Llama 70B, vLLM)
- 2x A10G (STT: faster-whisper, 50 streams each)
- CPU nodes for Piper TTS

Application Cluster:
- 3x 8-core nodes (coordination, API, dashboard)
- PostgreSQL primary + 2 replicas
- Redis cluster (3 nodes)

Estimated cost (Hetzner/cloud): $3,000-5,000/month
```

### Scaling Model
```
Per A10G GPU:
- STT: ~50 concurrent streams (faster-whisper)
- TTS: ~100 concurrent streams (Piper on CPU)

Per A100 80GB:
- LLM: ~20-30 concurrent conversations (Llama 70B)

For 100 concurrent calls:
- 2x A10G for STT
- 2x A100 for LLM (or 4x A10G with Llama 8B)
- CPU cluster for TTS
```

---

## 4. Project Structure

```
voice-agent-platform/
├── README.md
├── LICENSE                      # MIT or Apache 2.0
├── docker-compose.yml           # Local dev setup
├── kubernetes/                  # Production deployment
│   ├── helm/
│   └── manifests/
│
├── packages/
│   ├── core/                    # Shared types, utils
│   ├── voice-pipeline/          # STT + TTS integration
│   │   ├── src/
│   │   │   ├── stt/
│   │   │   │   ├── whisper.ts
│   │   │   │   └── streaming.ts
│   │   │   ├── tts/
│   │   │   │   ├── piper.ts
│   │   │   │   └── xtts.ts
│   │   │   └── vad/
│   │   │       └── silero.ts
│   │   └── package.json
│   │
│   ├── telephony/               # Phone integration
│   │   ├── src/
│   │   │   ├── freeswitch/
│   │   │   ├── jambonz/
│   │   │   └── webrtc/
│   │   └── package.json
│   │
│   ├── coordination/            # Task management
│   │   ├── src/
│   │   │   ├── task-manager.ts
│   │   │   ├── call-router.ts
│   │   │   ├── event-bus.ts
│   │   │   └── memory-store.ts
│   │   └── package.json
│   │
│   ├── agents/                  # Agent definitions
│   │   ├── scheduler/
│   │   │   ├── SOUL.md
│   │   │   ├── TOOLS.md
│   │   │   └── skills/
│   │   └── negotiator/
│   │
│   └── api/                     # REST + WebSocket API
│       ├── src/
│       │   ├── routes/
│       │   ├── websocket/
│       │   └── middleware/
│       └── package.json
│
├── apps/
│   └── dashboard/               # React supervisor UI
│       ├── src/
│       │   ├── components/
│       │   │   ├── MissionControl/
│       │   │   ├── CallCard/
│       │   │   ├── TranscriptViewer/
│       │   │   └── InterventionPanel/
│       │   └── pages/
│       └── package.json
│
├── infra/
│   ├── terraform/               # Cloud provisioning
│   ├── ansible/                 # Server configuration
│   └── docker/
│       ├── whisper/
│       ├── vllm/
│       ├── piper/
│       └── freeswitch/
│
└── docs/
    ├── architecture.md
    ├── deployment.md
    ├── api-reference.md
    └── contributing.md
```

---

## 5. API Specification

### REST Endpoints

```yaml
# Tasks
POST   /api/v1/tasks              # Create task
GET    /api/v1/tasks              # List tasks
GET    /api/v1/tasks/:id          # Get task
PATCH  /api/v1/tasks/:id          # Update task
DELETE /api/v1/tasks/:id          # Cancel task

# Calls
GET    /api/v1/calls              # List active calls
GET    /api/v1/calls/:id          # Get call details
POST   /api/v1/calls/:id/listen   # Start listening
POST   /api/v1/calls/:id/takeover # Human takeover
POST   /api/v1/calls/:id/instruct # Send instruction
POST   /api/v1/calls/:id/hangup   # End call

# Agents
GET    /api/v1/agents             # List agents
GET    /api/v1/agents/:id         # Get agent status
POST   /api/v1/agents/:id/restart # Restart agent

# Workers (people being called)
GET    /api/v1/workers            # List workers
POST   /api/v1/workers            # Add worker
GET    /api/v1/workers/:id        # Get worker
PATCH  /api/v1/workers/:id        # Update worker

# Recordings
GET    /api/v1/recordings         # List recordings
GET    /api/v1/recordings/:id     # Get recording
GET    /api/v1/recordings/:id/audio # Download audio
```

### WebSocket Events

```typescript
// Server → Client
interface ServerEvent {
  type: 
    | 'call:started'
    | 'call:connected'
    | 'call:transcript'
    | 'call:escalated'
    | 'call:ended'
    | 'task:created'
    | 'task:progress'
    | 'task:completed'
    | 'agent:status';
  data: Record<string, any>;
  timestamp: string;
}

// Client → Server
interface ClientEvent {
  type:
    | 'subscribe:task'
    | 'subscribe:call'
    | 'intervention:listen'
    | 'intervention:takeover'
    | 'intervention:instruct'
    | 'intervention:hangup';
  data: Record<string, any>;
}
```

---

## 6. Data Models

```typescript
// Task
interface Task {
  id: string;
  type: 'fill_shift' | 'booking' | 'survey' | 'notification';
  status: 'pending' | 'in_progress' | 'completed' | 'failed' | 'escalated';
  priority: number;
  createdAt: Date;
  updatedAt: Date;
  
  // Task-specific payload
  payload: {
    shift?: {
      date: string;
      startTime: string;
      endTime: string;
      role: string;
      location: string;
    };
    // ... other task types
  };
  
  // Execution state
  candidates: string[];       // Worker IDs to call
  currentIndex: number;
  calls: CallRecord[];
  result?: TaskResult;
}

// Call
interface Call {
  id: string;
  taskId: string;
  agentId: string;
  workerId: string;
  
  status: 'queued' | 'ringing' | 'connected' | 'ended';
  direction: 'outbound' | 'inbound';
  
  startedAt: Date;
  connectedAt?: Date;
  endedAt?: Date;
  duration?: number;
  
  outcome?: 'accepted' | 'declined' | 'no_answer' | 'escalated' | 'error';
  
  transcript: TranscriptEntry[];
  recording?: {
    url: string;
    duration: number;
  };
  
  escalation?: {
    reason: string;
    handledBy?: string;
    resolution?: string;
  };
}

// Transcript Entry
interface TranscriptEntry {
  timestamp: Date;
  speaker: 'agent' | 'worker' | 'supervisor';
  text: string;
  confidence?: number;
  isFinal: boolean;
}

// Worker (person being called)
interface Worker {
  id: string;
  name: string;
  phone: string;
  email?: string;
  
  preferences: {
    preferredTimes?: string[];
    noCallBefore?: string;
    noCallAfter?: string;
    language?: string;
  };
  
  history: {
    totalCalls: number;
    acceptanceRate: number;
    lastContact?: Date;
    notes?: string;
  };
}

// Agent
interface Agent {
  id: string;
  type: 'scheduler' | 'negotiator' | 'escalation';
  status: 'idle' | 'busy' | 'error';
  currentCallId?: string;
  
  stats: {
    callsToday: number;
    successRate: number;
    avgCallDuration: number;
  };
}
```

---

## 7. Voice Pipeline Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         VOICE PIPELINE                                   │
│                                                                          │
│  ┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐          │
│  │  Audio   │    │   VAD    │    │   STT    │    │   LLM    │          │
│  │  Input   │───▶│ (Silero) │───▶│(Whisper) │───▶│(Llama)   │          │
│  │ (mulaw)  │    │          │    │          │    │          │          │
│  └──────────┘    └──────────┘    └──────────┘    └──────────┘          │
│       ▲                                               │                 │
│       │                                               ▼                 │
│       │         ┌──────────────────────────────────────────┐           │
│       │         │         Conversation State               │           │
│       │         │  - Turn management                       │           │
│       │         │  - Interrupt detection                   │           │
│       │         │  - Context window                        │           │
│       │         └──────────────────────────────────────────┘           │
│       │                                               │                 │
│       │                                               ▼                 │
│  ┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐          │
│  │  Audio   │    │  Codec   │    │   TTS    │    │  Text    │          │
│  │  Output  │◀───│  Encode  │◀───│ (Piper)  │◀───│ Response │          │
│  │ (mulaw)  │    │          │    │          │    │          │          │
│  └──────────┘    └──────────┘    └──────────┘    └──────────┘          │
│                                                                          │
└─────────────────────────────────────────────────────────────────────────┘

Latency Budget (Target: <2s round-trip):
┌────────────────────────────────────────────────────────────┐
│  Component        │  Target    │  Notes                   │
├────────────────────────────────────────────────────────────┤
│  Audio capture    │  50ms      │  Buffer accumulation     │
│  VAD detection    │  20ms      │  Silero is fast          │
│  STT inference    │  300ms     │  faster-whisper + GPU    │
│  LLM inference    │  500ms     │  Llama 8B, first token   │
│  LLM generation   │  300ms     │  Streaming ~50 tokens    │
│  TTS synthesis    │  100ms     │  Piper streaming         │
│  Audio playback   │  50ms      │  Network + buffer        │
├────────────────────────────────────────────────────────────┤
│  TOTAL            │  1,320ms   │  Under 2s target ✓       │
└────────────────────────────────────────────────────────────┘
```

---

## 8. Deployment Architecture

### Development (docker-compose)

```yaml
version: '3.8'

services:
  # Inference
  whisper:
    image: voice-agent/whisper:latest
    deploy:
      resources:
        reservations:
          devices:
            - capabilities: [gpu]
    ports:
      - "8001:8001"
  
  vllm:
    image: vllm/vllm-openai:latest
    command: --model meta-llama/Meta-Llama-3.1-8B-Instruct
    deploy:
      resources:
        reservations:
          devices:
            - capabilities: [gpu]
    ports:
      - "8000:8000"
  
  piper:
    image: voice-agent/piper:latest
    ports:
      - "8002:8002"
  
  # Telephony
  freeswitch:
    image: signalwire/freeswitch:latest
    ports:
      - "5060:5060/udp"
      - "5060:5060/tcp"
      - "8021:8021"
  
  # Application
  api:
    build: ./packages/api
    environment:
      - DATABASE_URL=postgres://postgres:postgres@db:5432/voiceagent
      - REDIS_URL=redis://redis:6379
    ports:
      - "3000:3000"
    depends_on:
      - db
      - redis
  
  coordination:
    build: ./packages/coordination
    environment:
      - DATABASE_URL=postgres://postgres:postgres@db:5432/voiceagent
      - REDIS_URL=redis://redis:6379
      - WHISPER_URL=http://whisper:8001
      - VLLM_URL=http://vllm:8000
      - PIPER_URL=http://piper:8002
    depends_on:
      - db
      - redis
      - whisper
      - vllm
      - piper
  
  dashboard:
    build: ./apps/dashboard
    ports:
      - "3001:3000"
  
  # Infrastructure
  db:
    image: pgvector/pgvector:pg16
    environment:
      - POSTGRES_DB=voiceagent
      - POSTGRES_PASSWORD=postgres
    volumes:
      - pgdata:/var/lib/postgresql/data
  
  redis:
    image: redis:7-alpine
    volumes:
      - redisdata:/data

volumes:
  pgdata:
  redisdata:
```

### Production (Kubernetes)

```
┌─────────────────────────────────────────────────────────────────┐
│                      Kubernetes Cluster                          │
│                                                                  │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │  Ingress (nginx-ingress)                                    ││
│  │  - dashboard.voiceagent.example.com                         ││
│  │  - api.voiceagent.example.com                               ││
│  └─────────────────────────────────────────────────────────────┘│
│                              │                                   │
│  ┌───────────────────────────┼───────────────────────────────┐  │
│  │  Application Namespace    │                                │  │
│  │  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐         │  │
│  │  │   API   │ │  Coord  │ │Dashboard│ │ Worker  │         │  │
│  │  │ (3 pods)│ │ (3 pods)│ │ (2 pods)│ │ (N pods)│         │  │
│  │  └─────────┘ └─────────┘ └─────────┘ └─────────┘         │  │
│  └───────────────────────────────────────────────────────────┘  │
│                                                                  │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │  Inference Namespace (GPU nodes)                           │  │
│  │  ┌───────────────┐ ┌───────────────┐ ┌───────────────┐   │  │
│  │  │    vLLM       │ │    Whisper    │ │    Piper      │   │  │
│  │  │  (2x A100)    │ │  (2x A10G)    │ │  (CPU nodes)  │   │  │
│  │  └───────────────┘ └───────────────┘ └───────────────┘   │  │
│  └───────────────────────────────────────────────────────────┘  │
│                                                                  │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │  Data Namespace                                            │  │
│  │  ┌───────────────┐ ┌───────────────┐ ┌───────────────┐   │  │
│  │  │  PostgreSQL   │ │    Redis      │ │    MinIO      │   │  │
│  │  │  (HA cluster) │ │  (cluster)    │ │  (recordings) │   │  │
│  │  └───────────────┘ └───────────────┘ └───────────────┘   │  │
│  └───────────────────────────────────────────────────────────┘  │
│                                                                  │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │  Telephony Namespace                                       │  │
│  │  ┌───────────────┐                                        │  │
│  │  │  FreeSWITCH   │ ◀──── SIP Trunk (VoIP provider)       │  │
│  │  │  (2 pods)     │                                        │  │
│  │  └───────────────┘                                        │  │
│  └───────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 9. Timeline

### Phase 1: Foundation (Weeks 1-2)
- [ ] Project setup (monorepo, CI/CD)
- [ ] Docker containers for inference (Whisper, vLLM, Piper)
- [ ] Basic voice pipeline (STT → LLM → TTS)
- [ ] Single call test end-to-end

### Phase 2: Core Platform (Weeks 3-4)
- [ ] Task manager service
- [ ] Call orchestration
- [ ] Agent framework integration (OpenClaw)
- [ ] PostgreSQL + Redis setup
- [ ] Event bus (Redis Streams)

### Phase 3: Telephony (Weeks 5-6)
- [ ] FreeSWITCH setup
- [ ] SIP trunk integration
- [ ] Outbound calling
- [ ] Call recording

### Phase 4: Dashboard (Weeks 7-8)
- [ ] React dashboard scaffolding
- [ ] Real-time WebSocket updates
- [ ] Call monitoring UI
- [ ] Intervention controls

### Phase 5: Polish (Weeks 9-10)
- [ ] Error handling
- [ ] Retry logic
- [ ] Monitoring & alerting
- [ ] Documentation
- [ ] Demo preparation

**Total: ~10 weeks to production-ready MVP**

---

## 10. Risks & Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| STT latency too high | Poor UX | Use faster-whisper + GPU, tune VAD |
| LLM hallucinations | Bad calls | Strong prompting, guardrails, escalation triggers |
| FreeSWITCH complexity | Delays | Consider Jambonz for simpler API |
| GPU costs | Budget | Start with Llama 8B, scale up as needed |
| Call quality issues | Bad UX | Extensive testing, audio preprocessing |
| Scaling bottlenecks | Can't handle load | Load test early, horizontal scaling |

---

## 11. Success Metrics

### MVP Demo
- [ ] Complete one shift-fill task autonomously
- [ ] Handle yes/no/escalation paths
- [ ] Dashboard shows real-time progress
- [ ] Human intervention works
- [ ] Call recording + transcript available

### Production Readiness
- [ ] 100 concurrent calls sustained
- [ ] <2s response latency (p95)
- [ ] 99.9% uptime
- [ ] <5% escalation rate (after tuning)
- [ ] Cost < $0.05/call average

---

## 12. Open Questions

1. **VoIP provider:** Which SIP trunk provider? (Telnyx, Bandwidth, SignalWire?)
2. **WebRTC priority:** Browser calls or phone-first?
3. **Agent model:** Llama 8B vs 70B for MVP?
4. **Multi-language:** Scope for non-English?
5. **Compliance:** GDPR, call recording consent laws?

---

## Next Steps

1. **Immediate:** Set up GitHub repo, project structure
2. **This week:** Get Whisper + vLLM + Piper running in Docker
3. **Next week:** Build minimal voice pipeline test
4. **Then:** FreeSWITCH + first real call

---

*Last updated: 2026-02-27*
