# C4 Architecture Diagrams — Voice Agent Platform

**Project:** Voice Agent MVP  
**Bead:** CL-mks  
**Date:** 2026-02-27  
**Author:** Jarvis (Architect)

This document contains C4 architecture diagrams at multiple levels of abstraction, following the [C4 model](https://c4model.com/).

---

## Level 1: System Context Diagram

Shows the Voice Agent Platform in its environment, including external actors and systems.

```mermaid
C4Context
    title System Context - Voice Agent Platform

    Person(supervisor, "Human Supervisor", "Monitors and intervenes in agent calls")
    Person(caller, "End User", "Receives calls from voice agents")
    Person(admin, "System Admin", "Manages agents, tasks, and system configuration")

    System(voiceAgentPlatform, "Voice Agent Platform", "Multi-agent voice coordination system for automated phone calls and supervision")

    System_Ext(voipProvider, "VoIP Provider", "SIP trunking for PSTN connectivity (e.g., Telnyx, Bandwidth)")
    System_Ext(pstn, "PSTN Network", "Public telephone network")
    System_Ext(webBrowser, "Web Browser", "WebRTC calls from browser")

    Rel(supervisor, voiceAgentPlatform, "Monitors calls, intervenes", "WebSocket, HTTPS")
    Rel(admin, voiceAgentPlatform, "Manages tasks, agents", "HTTPS, REST API")
    
    Rel(voiceAgentPlatform, voipProvider, "Initiates/receives calls", "SIP")
    Rel(voipProvider, pstn, "Routes calls", "SIP/PSTN")
    Rel(pstn, caller, "Delivers call", "Phone call")
    
    Rel(webBrowser, voiceAgentPlatform, "WebRTC voice", "WebRTC")
    Rel(caller, webBrowser, "Uses", "")

    UpdateLayoutConfig($c4ShapeInRow="3", $c4BoundaryInRow="1")
```

---

## Level 2: Container Diagram

Shows the high-level technology choices and how containers communicate.

```mermaid
C4Container
    title Container Diagram - Voice Agent Platform

    Person(supervisor, "Human Supervisor", "Monitors and intervenes in agent calls")
    Person(caller, "End User", "Receives calls from voice agents")

    System_Boundary(voicePlatform, "Voice Agent Platform") {
        Container(webDashboard, "Web Dashboard", "React, Next.js", "Real-time mission control UI for supervisors")
        Container(apiGateway, "API Gateway", "Node.js, Express", "REST API + WebSocket server for dashboard and external integrations")
        
        Container(voiceGateway, "Voice Gateway", "Node.js, LiveKit Agents", "Manages voice sessions, audio streaming, agent routing")
        
        Container(coordination, "Coordination Service", "Node.js", "Task management, call routing, event bus, session orchestration")
        
        Container(agentPool, "Agent Pool", "OpenClaw Runtime", "AI agent instances with SOUL.md personalities and tool access")
        
        Container(voicePipeline, "Voice Pipeline", "Python, faster-whisper, vLLM, Piper", "STT → LLM → TTS processing")
        
        Container(telephony, "Telephony Service", "Jambonz, FreeSWITCH", "SIP/WebRTC server for phone calls")
        
        ContainerDb(postgres, "PostgreSQL + pgvector", "PostgreSQL 16", "Conversation history, task state, worker profiles, semantic search")
        ContainerDb(redis, "Redis", "Redis 7", "Event bus (Streams), session cache, real-time pub/sub")
        ContainerDb(minio, "MinIO", "S3-compatible", "Call recordings, audio artifacts")
    }

    System_Ext(voipProvider, "VoIP Provider", "SIP trunk")
    System_Ext(pstn, "PSTN", "Phone network")

    Rel(supervisor, webDashboard, "Views calls, intervenes", "HTTPS, WebSocket")
    Rel(webDashboard, apiGateway, "Fetches data, subscribes to events", "HTTPS, WSS")
    
    Rel(apiGateway, coordination, "Task CRUD, call control", "gRPC, HTTP")
    Rel(apiGateway, redis, "Subscribe to events", "Redis Streams")
    
    Rel(coordination, agentPool, "Assign tasks, route calls", "HTTP, gRPC")
    Rel(coordination, postgres, "Read/write tasks, workers", "SQL")
    Rel(coordination, redis, "Publish events, cache sessions", "Redis protocol")
    
    Rel(voiceGateway, voicePipeline, "Send audio, receive synthesis", "Audio streams, HTTP")
    Rel(voiceGateway, agentPool, "Forward transcripts, get responses", "HTTP, WebSocket")
    Rel(voiceGateway, redis, "Stream events, cache state", "Redis protocol")
    Rel(voiceGateway, telephony, "RTP audio streams", "RTP/SRTP")
    
    Rel(agentPool, postgres, "Context retrieval, memory search", "SQL, pgvector")
    Rel(agentPool, redis, "Shared memory, caching", "Redis protocol")
    
    Rel(telephony, voipProvider, "SIP signaling, RTP media", "SIP, RTP")
    Rel(voipProvider, pstn, "PSTN routing", "SIP/TDM")
    Rel(pstn, caller, "Delivers call", "Voice")
    
    Rel(coordination, minio, "Store recordings", "S3 API")
    Rel(voiceGateway, minio, "Save call audio", "S3 API")

    UpdateLayoutConfig($c4ShapeInRow="3", $c4BoundaryInRow="1")
```

---

## Level 3: Component Diagram — Voice Pipeline

Shows internal components of the Voice Pipeline container responsible for STT, LLM, and TTS.

```mermaid
C4Component
    title Component Diagram - Voice Pipeline

    Container_Boundary(voicePipeline, "Voice Pipeline") {
        Component(audioRouter, "Audio Router", "Node.js", "Routes incoming/outgoing audio streams, handles codec conversion")
        
        Component(vadEngine, "VAD Engine", "Silero VAD", "Voice Activity Detection — detects speech boundaries for streaming STT")
        
        Component(sttEngine, "STT Engine", "faster-whisper", "Streaming speech-to-text using Whisper Large v3 Turbo on GPU")
        
        Component(llmEngine, "LLM Engine", "vLLM + Llama 3.2 3B", "Streaming text generation for agent responses")
        
        Component(ttsEngine, "TTS Engine", "Piper1-GPL", "Text-to-speech synthesis (CPU-based, low latency)")
        
        Component(bargeInHandler, "Barge-In Handler", "Node.js", "Detects user interruption, cancels TTS playback")
        
        Component(contextManager, "Context Manager", "Node.js", "Manages conversation turns, LLM context window, memory injection")
        
        ComponentDb(turnCache, "Turn Cache", "Redis", "Buffers partial transcripts, tracks turn state")
    }

    Container_Ext(voiceGateway, "Voice Gateway", "Manages voice sessions")
    Container_Ext(agentPool, "Agent Pool", "AI agent logic")
    ContainerDb_Ext(postgres, "PostgreSQL", "Conversation history")

    Rel(voiceGateway, audioRouter, "Send audio chunks", "Audio stream")
    Rel(audioRouter, vadEngine, "Raw audio", "PCM/opus")
    
    Rel(vadEngine, sttEngine, "Speech segments", "Audio chunks")
    Rel(sttEngine, contextManager, "Transcript (partial/final)", "JSON")
    
    Rel(contextManager, agentPool, "Final transcript + context", "HTTP")
    Rel(agentPool, contextManager, "Agent response text", "HTTP streaming")
    
    Rel(contextManager, llmEngine, "Prompt + conversation history", "HTTP")
    Rel(llmEngine, contextManager, "Streaming tokens", "SSE")
    
    Rel(contextManager, ttsEngine, "Text chunks (sentence-level)", "HTTP")
    Rel(ttsEngine, audioRouter, "Synthesized audio", "WAV/opus")
    
    Rel(audioRouter, voiceGateway, "Audio output", "RTP/opus")
    
    Rel(bargeInHandler, vadEngine, "Monitor for speech", "")
    Rel(bargeInHandler, ttsEngine, "Cancel playback on interrupt", "")
    
    Rel(contextManager, turnCache, "Cache partial turns", "Redis protocol")
    Rel(contextManager, postgres, "Save completed turns", "SQL")

    UpdateLayoutConfig($c4ShapeInRow="2", $c4BoundaryInRow="1")
```

### Voice Pipeline Flow

**Normal Turn:**
1. Audio → VAD Engine detects speech
2. VAD → STT Engine streams transcription
3. STT → Context Manager buffers until final transcript
4. Context Manager → LLM Engine generates response (streaming)
5. LLM tokens → TTS Engine synthesizes in chunks
6. TTS audio → Audio Router → back to caller

**Barge-In (User Interrupts):**
1. Barge-In Handler detects speech during TTS playback
2. Cancels TTS Engine immediately
3. Clears audio buffer
4. Starts new turn with user's speech

---

## Level 3: Component Diagram — Coordination Layer

Shows internal components of the Coordination Service responsible for task management, agent orchestration, and event distribution.

```mermaid
C4Component
    title Component Diagram - Coordination Layer

    Container_Boundary(coordination, "Coordination Service") {
        Component(taskManager, "Task Manager", "Node.js", "Creates tasks, tracks state, assigns to call queue")
        
        Component(callRouter, "Call Router", "Node.js", "Agent pool management, load balancing, failover logic")
        
        Component(sessionOrchestrator, "Session Orchestrator", "Node.js", "Manages call lifecycle, handoffs between agents, escalation")
        
        Component(eventBus, "Event Bus", "Redis Streams Consumer", "Distributes real-time events to subscribers (dashboard, analytics)")
        
        Component(handoffCoordinator, "Handoff Coordinator", "Node.js", "Manages warm transfers between specialist agents")
        
        Component(escalationHandler, "Escalation Handler", "Node.js", "Detects escalation triggers, notifies supervisors, routes to human")
        
        Component(memoryManager, "Memory Manager", "Node.js", "Retrieves conversation context, searches semantic memory (pgvector)")
        
        ComponentDb(sessionStore, "Session Store", "Redis", "Active call state, agent assignments, context buffers")
    }

    Container_Ext(agentPool, "Agent Pool", "OpenClaw agents")
    Container_Ext(voiceGateway, "Voice Gateway", "Audio sessions")
    Container_Ext(apiGateway, "API Gateway", "REST + WebSocket")
    ContainerDb_Ext(postgres, "PostgreSQL", "Tasks, workers, history")
    ContainerDb_Ext(redisStreams, "Redis Streams", "Event log")

    Rel(apiGateway, taskManager, "Create task", "HTTP POST")
    Rel(taskManager, postgres, "Save task", "SQL INSERT")
    Rel(taskManager, callRouter, "Enqueue call", "Internal call")
    
    Rel(callRouter, agentPool, "Acquire agent", "gRPC")
    Rel(callRouter, sessionOrchestrator, "Start session", "Internal call")
    Rel(callRouter, sessionStore, "Track assignment", "Redis SET")
    
    Rel(sessionOrchestrator, voiceGateway, "Initiate call", "HTTP POST")
    Rel(voiceGateway, sessionOrchestrator, "Call events (connected, ended)", "WebSocket")
    
    Rel(sessionOrchestrator, handoffCoordinator, "Request handoff", "Internal call")
    Rel(handoffCoordinator, agentPool, "Load specialist agent", "gRPC")
    Rel(handoffCoordinator, memoryManager, "Transfer context", "Internal call")
    
    Rel(sessionOrchestrator, escalationHandler, "Escalation trigger", "Internal call")
    Rel(escalationHandler, eventBus, "Publish escalation alert", "Redis XADD")
    Rel(escalationHandler, apiGateway, "Notify supervisor", "WebSocket push")
    
    Rel(memoryManager, postgres, "Vector search (pgvector)", "SQL")
    Rel(memoryManager, sessionStore, "Cache context", "Redis SET/GET")
    
    Rel(sessionOrchestrator, eventBus, "Publish call events", "Redis XADD")
    Rel(eventBus, redisStreams, "Append events", "XADD")
    Rel(eventBus, apiGateway, "Stream to subscribers", "WebSocket")

    UpdateLayoutConfig($c4ShapeInRow="3", $c4BoundaryInRow="1")
```

### Coordination Flows

**Task Creation → Call Execution:**
1. API Gateway → Task Manager: Create task
2. Task Manager → Postgres: Persist task
3. Task Manager → Call Router: Enqueue
4. Call Router → Agent Pool: Acquire agent
5. Call Router → Session Orchestrator: Start session
6. Session Orchestrator → Voice Gateway: Initiate call

**Agent Handoff (Specialist Routing):**
1. Agent detects need for specialist (e.g., booking → payment)
2. Session Orchestrator → Handoff Coordinator: Request handoff
3. Handoff Coordinator → Memory Manager: Extract context
4. Handoff Coordinator → Agent Pool: Load specialist agent
5. Handoff Coordinator → Voice Gateway: Announce transfer
6. Session Orchestrator: Switch active agent

**Escalation to Human:**
1. Agent/Escalation Handler detects trigger (confused user, complex request)
2. Escalation Handler → Event Bus: Publish alert
3. Event Bus → API Gateway → Dashboard: Real-time notification
4. Supervisor clicks "Take Over"
5. Session Orchestrator → Voice Gateway: Transfer to human line

---

## Diagram Usage Guidelines

### When to Use Each Level

| Level | Audience | Use Case |
|-------|----------|----------|
| **System Context** | Executives, stakeholders | High-level pitch, funding decks, non-technical overview |
| **Container** | Product managers, architects | Technology stack decisions, deployment planning |
| **Component (Voice Pipeline)** | ML engineers, voice specialists | Optimizing latency, debugging audio issues |
| **Component (Coordination)** | Backend engineers, DevOps | Scaling, event flow, state management |

### Rendering These Diagrams

**Mermaid CLI:**
```bash
mmdc -i c4-diagrams.md -o c4-diagrams.pdf
```

**GitHub/GitLab:** Renders natively in markdown preview

**Confluence/Notion:** Use Mermaid plugins

**Presentation Decks:** Export as SVG via [Mermaid Live Editor](https://mermaid.live)

---

## Architectural Decision Records Referenced

- [ADR-001: Voice Pipeline Architecture](./adrs/ADR-001-voice-pipeline.md)
- [ADR-002: Telephony Infrastructure](./adrs/ADR-002-telephony-infrastructure.md)
- [ADR-003: Agent Architecture](./adrs/ADR-003-agent-architecture.md)

---

## Changelog

| Date | Author | Change |
|------|--------|--------|
| 2026-02-27 | Jarvis | Initial C4 diagrams (Levels 1-3) |

---

**Next Steps:**
1. Review diagrams with stakeholders
2. Update as ADRs evolve
3. Create deployment view (C4 Level 3 for infrastructure)
4. Add dynamic view (sequence diagrams) for critical flows
