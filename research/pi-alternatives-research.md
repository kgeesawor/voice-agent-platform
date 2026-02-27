# Pi Harness & OpenClaw Alternatives Research
## Voice Agent Coordination System Options

**Research Date:** 2026-02-27  
**Purpose:** Evaluate Pi agent harness and OpenClaw alternatives for building a voice agent coordination system

---

## Executive Summary

Three distinct architectures emerged from this research:

1. **Pi/OpenClaw:** General-purpose agent harness with optional voice via TTS/STT tools
2. **Stimm:** Dual-agent voice orchestration (fast conversational + deep reasoning agents)
3. **TEN Framework:** Real-time multimodal conversational AI framework

**Key Finding:** None of these are direct "OpenClaw forks" — they solve different problems. Pi is a coding agent harness. Stimm is voice-first dual-agent orchestration. TEN is a multimodal framework. OpenClaw is unique in its multi-channel personal assistant architecture.

---

## 1. Pi Agent Harness (oh-my-pi)

### What It Is
- **Project:** [can1357/oh-my-pi](https://github.com/can1357/oh-my-pi) (fork of [badlogic/pi-mono](https://github.com/badlogic/pi-mono))
- **Type:** Terminal-native AI coding agent with tool harness
- **Stars:** 1.5k (oh-my-pi), 17.6k (pi-mono)
- **Primary Use:** Interactive coding in terminal, not voice-first

### Architecture
```
Terminal (TUI) → Agent Runtime → Tool Harness → [LSP, Browser, Python, SSH, etc.]
```

**Core Components:**
- **Agent Core:** RPC-based agent runtime with tool calling and state management
- **Tool Harness:** Extensible tool system (40+ tools: read, write, edit, bash, python, LSP, browser, task/subagents)
- **TUI:** Terminal UI with differential rendering, session management, branching
- **Hashline Edits:** Content-hash anchored file edits (no "string not found" errors)
- **Model Roles:** Different models for different purposes (default, smol, slow, plan, commit)

### Voice Capabilities
**Not voice-native.** Voice support is indirect:
- Can use `ask` tool for interactive questions (text-based)
- Can execute TTS via bash tool or custom tools
- No real-time voice pipeline (VAD → STT → LLM → TTS)
- No turn detection or interruption handling

### Multi-Agent Coordination
**Yes — Task Tool (Subagent System):**
- Parallel execution with specialized agents (explore, plan, designer, reviewer, task, quick_task)
- Real-time artifact streaming
- Isolated execution in git worktrees
- Custom agents: `~/.omp/agent/agents/` and `.omp/agents/`
- **Pattern:** Spawn → Execute → Stream results → Apply patches

**Not designed for voice agent handoffs.** Coordination is file/code-based, not conversational.

### Key Strengths
- **Coding-first:** LSP integration, format-on-write, diagnostics, 40+ languages
- **Hashline edits:** Eliminates patch application failures
- **Rich toolset:** Python IPython kernel, browser automation, SSH, web search
- **Session management:** Branching, compaction, autonomous memory
- **Custom extensions:** Hooks, skills, custom tools (TypeScript)
- **Universal config discovery:** Reads Claude Code, Cursor, Windsurf, Gemini, Codex configs

### Limitations for Voice Agents
- ❌ No real-time voice pipeline
- ❌ No VAD or turn detection
- ❌ No interruption handling
- ❌ Terminal-bound (not WebRTC or phone-friendly)
- ❌ Coordination is file/code-based, not conversational

### Verdict for Voice Agent MVP
**Not suitable as primary harness.** Pi is optimized for terminal-based coding workflows. For voice, you'd need to build the entire real-time voice stack on top of it.

**Potential role:** Backend orchestration for coding tasks *triggered by* a voice agent, but not the voice agent itself.

---

## 2. Stimm (stimm-ai/stimm)

### What It Is
- **Project:** [stimm-ai/stimm](https://github.com/stimm-ai/stimm)
- **Type:** Dual-agent voice orchestration platform built on LiveKit Agents
- **License:** MIT
- **Primary Use:** Real-time conversational voice AI with fast response + deep reasoning

### Architecture
```
User (WebRTC/Phone) ↔ LiveKit Room
                     ↔ VoiceAgent (fast LLM for turn-by-turn speech)
                     ↔ Supervisor (deep LLM for reasoning, tools, planning)
                     ↔ Data Channels (typed protocol messages)
```

**Dual-Agent Design:**
1. **VoiceAgent:** Low-latency spoken interaction (VAD → STT → fast LLM → TTS)
2. **Supervisor:** Deep reasoning, planning, tool orchestration

**Modes:**
- `autonomous`: Voice agent acts independently
- `relay`: Voice agent only speaks supervisor instructions
- `hybrid` (default): Autonomous with supervisor steering

### Voice Capabilities
**Voice-native, built on LiveKit Agents:**
- **Real-time voice loop:** VAD → STT → LLM → TTS
- **Providers:** Deepgram (STT), OpenAI/ElevenLabs (TTS), various VAD options
- **Pre-TTS buffering:** NONE, LOW, MEDIUM (default), HIGH
- **Turn detection:** Via LiveKit Agents framework
- **Interruption handling:** Supported via LiveKit
- **Transport:** WebRTC (LiveKit) — works in browser, phone (via SIP), native apps

**Voice Quality:**
- Low-latency conversational loop
- Streaming output
- Full-duplex (via turn detection)

### Multi-Agent Coordination
**Yes — Dual-Agent Protocol:**
- VoiceAgent and Supervisor exchange typed messages over LiveKit data channels
- Supervisor can:
  - Watch transcript
  - Steer behavior asynchronously
  - Use tools (without blocking voice agent)
  - Override voice agent responses

**Python + TypeScript supervisors supported:**
```python
class MySupervisor(Supervisor):
    async def on_transcript(self, msg: TranscriptMessage):
        if not msg.partial:
            result = await my_big_llm.process(msg.text)
            await self.instruct(result.text, speak=True)
```

```typescript
client.on("transcript", async (msg) => {
  if (!msg.partial) {
    const result = await myAgent.process(msg.text);
    await client.instruct({ text: result, speak: true, priority: "normal" });
  }
});
```

**Pattern:** Fast agent speaks, supervisor steers/intervenes.

### Key Strengths
- **Voice-first:** Built for real-time conversational AI
- **Dual-agent architecture:** Fast response + deep reasoning
- **LiveKit foundation:** WebRTC, SIP, native apps, production-ready
- **Typed protocol:** Structured messages between agents
- **Wizard-friendly:** Provider catalog API for onboarding UIs
- **Runtime-safe:** Provider contract validation

### Limitations
- ⚠️ Tightly coupled to LiveKit Agents framework
- ⚠️ Python/TypeScript only (not multi-language like OpenClaw)
- ⚠️ Voice-only (no Telegram, Slack, WhatsApp channels like OpenClaw)
- ⚠️ Supervisor is *optional* — not required for all use cases

### Verdict for Voice Agent MVP
**Strong fit for voice-first use case.** If your MVP is primarily real-time voice conversations (browser/phone), Stimm provides the exact dual-agent pattern you need.

**Trade-off:** Less general-purpose than OpenClaw (no multi-channel support), but far more voice-optimized.

---

## 3. TEN Framework (TEN-framework/ten-framework)

### What It Is
- **Project:** [TEN-framework/ten-framework](https://github.com/TEN-framework/ten-framework)
- **Type:** Open-source framework for real-time multimodal conversational AI
- **License:** Apache 2.0 (with restrictions on certain folders)
- **Stars:** ~8k+ across ecosystem
- **Primary Use:** Real-time multimodal agents (voice, video, avatars, doodles, transcription, etc.)

### Architecture
```
Frontend (WebRTC/WebSocket) ↔ TEN Agent Examples ↔ Extensions (STT, LLM, TTS, VAD, etc.)
                                                 ↔ TMAN Designer (visual config)
```

**Core Components:**
- **TEN Framework:** Real-time multimodal agent runtime
- **Agent Examples:** Pre-built use cases (voice assistant, doodler, speaker diarization, lip sync avatars, SIP calls)
- **TEN VAD:** Low-latency voice activity detection
- **TEN Turn Detection:** Full-duplex dialogue
- **TMAN Designer:** Visual configuration tool (localhost:49483)
- **Extensions:** Modular components (STT, LLM, TTS, avatars, memory, etc.)

### Voice Capabilities
**Voice-native, multimodal:**
- **Real-time voice:** VAD → STT → LLM → TTS pipeline
- **Turn detection:** Full-duplex conversation flow
- **Providers:** Deepgram, OpenAI, ElevenLabs, Agora, others
- **Transport:** WebRTC (Agora), WebSocket
- **Latency:** Low-latency optimized (<400ms examples in ecosystem)
- **Interruption handling:** Yes (via VAD/turn detection)

**Beyond voice:**
- **Video:** Live2D avatars, realistic avatars (HeyGen, Tavus, Trulience)
- **Vision:** Screen share, image input
- **Doodler:** Voice → hand-drawn sketches
- **SIP:** Phone call integration (Twilio)

### Multi-Agent Coordination
**Modular extension system, not multi-agent coordination:**
- Extensions communicate via TEN runtime
- Each agent example is a graph of extensions (STT → LLM → TTS → Avatar → etc.)
- **Not designed for agent-to-agent handoffs** like OpenClaw or Stimm supervisor pattern

**Pattern:** Single agent composed of multiple extension modules.

### Key Strengths
- **Multimodal:** Voice, video, vision, avatars
- **Visual designer:** TMAN Designer for no-code configuration
- **Production examples:** Voice assistant, doodler, speaker diarization, lip sync avatars, SIP calls
- **Extension marketplace:** Growing library of pre-built extensions
- **Low latency:** Optimized for real-time
- **Docker-friendly:** Pre-built containers, deployment guides

### Limitations
- ⚠️ Not a general-purpose agent harness (focused on real-time multimodal agents)
- ⚠️ Extension-based, not tool-based (less flexible than OpenClaw/Pi tool harness)
- ⚠️ No built-in multi-channel support (no Telegram, Slack, etc.)
- ⚠️ Agent-to-agent coordination not a primary design goal

### Verdict for Voice Agent MVP
**Strong fit for multimodal voice use cases.** If your MVP includes avatars, video, or other real-time media, TEN is purpose-built for this.

**Trade-off:** Less general-purpose than OpenClaw, but more batteries-included for specific multimodal use cases.

---

## 4. LiveKit Agents Framework (underlying Stimm)

### What It Is
- **Project:** [livekit/agents](https://docs.livekit.io/agents/)
- **Type:** Realtime framework for voice, video, and physical AI agents
- **Foundation:** Stimm is built on top of this
- **Primary Use:** Add Python/Node.js programs to LiveKit rooms as full realtime participants

### Architecture
```
Frontend (WebRTC) ↔ LiveKit Room ↔ Agent (Python/Node.js)
                                 ↔ AI Providers (LLM, STT, TTS, etc.)
```

**Core Features:**
- Voice, video, text agents
- STT-LLM-TTS pipeline handling
- Turn detection and interruptions
- Tool use (LLM function calling)
- Multi-agent handoff
- Extensive integrations (most AI providers)
- Agent server orchestration, load balancing
- Kubernetes-ready

### Voice Capabilities
**Built for voice:**
- Real-time STT-LLM-TTS pipelines
- State-of-the-art turn detection
- Interruption handling
- WebRTC + telephony support

### Multi-Agent Coordination
**Multi-agent handoff supported:**
- Break down complex workflows
- Agent-to-agent handoffs
- Tool forwarding to frontend
- Multi-agent workflows

**Pattern:** Agent handoff via LiveKit rooms and data channels.

### Key Strengths
- **Production-ready:** Load balancing, K8s support, observability
- **Open source:** Apache 2.0
- **Provider-agnostic:** Plugins for most AI providers
- **Developer-first:** Code, not config
- **LiveKit Inference:** Run models without API keys (in LiveKit Cloud)

### Limitations
- ⚠️ Requires LiveKit infrastructure (self-hosted or cloud)
- ⚠️ Python/Node.js only
- ⚠️ WebRTC-centric (no native Telegram/Slack/WhatsApp like OpenClaw)

### Verdict for Voice Agent MVP
**Excellent foundation if starting from scratch.** Stimm is a higher-level abstraction on top of this.

---

## 5. Other Notable Voice Agent Projects

### axiom-voice-agent
- **URL:** [pheonix-delta/axiom-voice-agent](https://github.com/pheonix-delta/axiom-voice-agent)
- **Focus:** <400ms latency, 4GB VRAM, fully offline, edge robotics
- **Verdict:** Optimized for low-resource edge devices, not multi-agent coordination

### BentoVoiceAgent
- **URL:** [bentoml/BentoVoiceAgent](https://github.com/bentoml/BentoVoiceAgent)
- **Focus:** Phone calling with open source models
- **Verdict:** SIP/phone focus, less general-purpose

---

## Comparison Matrix

| Feature | Pi (oh-my-pi) | Stimm | TEN Framework | LiveKit Agents | OpenClaw |
|---------|---------------|-------|---------------|----------------|----------|
| **Primary Use** | Terminal coding | Voice orchestration | Multimodal agents | Voice/video agents | Personal assistant |
| **Voice Pipeline** | ❌ No | ✅ Yes (dual-agent) | ✅ Yes (extension-based) | ✅ Yes | ⚠️ Optional (via tools) |
| **Real-time Voice** | ❌ | ✅ WebRTC/SIP | ✅ WebRTC/SIP | ✅ WebRTC/SIP | ⚠️ Via ElevenLabs |
| **Turn Detection** | ❌ | ✅ | ✅ | ✅ | ❌ |
| **Interruptions** | ❌ | ✅ | ✅ | ✅ | ❌ |
| **Multi-Agent** | ✅ Task tool (subagents) | ✅ Dual-agent (voice + supervisor) | ⚠️ Extension modules | ✅ Handoffs | ✅ sessions_send |
| **Coordination Pattern** | Spawn → Execute → Apply | Fast speaks, supervisor steers | Extension graph | Room-based handoffs | Message passing |
| **Channels** | Terminal | WebRTC, SIP | WebRTC, SIP, WebSocket | WebRTC, SIP | WhatsApp, Telegram, Slack, Discord, etc. |
| **Languages** | TypeScript, Python, Go, many (via LSP) | Python, TypeScript | Python, TypeScript, Go | Python, Node.js | TypeScript |
| **Tool System** | ✅ 40+ tools | ⚠️ LLM tools | ⚠️ Extension-based | ✅ Tool use | ✅ browser, canvas, nodes, cron, etc. |
| **Session Mgmt** | ✅ Branching, compaction, memory | ⚠️ LiveKit rooms | ⚠️ Agent state | ✅ Agent sessions | ✅ Session keys, isolation |
| **Production Ready** | ✅ Terminal use | ✅ LiveKit Cloud | ✅ Docker, cloud | ✅ K8s, load balancing | ✅ Daemon, channels |
| **License** | MIT | MIT | Apache 2.0 | Apache 2.0 | MIT |

---

## Voice Agent Coordination Patterns

### 1. Dual-Agent (Stimm)
```
User → VoiceAgent (fast LLM, low-latency)
     ↘ Supervisor (deep LLM, tools, planning) → steers VoiceAgent
```
**Pros:**
- Fast response (voice agent) + deep reasoning (supervisor)
- Supervisor doesn't block voice loop
- Clear separation of concerns

**Cons:**
- Requires managing two agent contexts
- Supervisor and voice agent must stay in sync

### 2. Task-Based (Pi)
```
Main Agent → spawns Task Agents → executes → returns results
```
**Pros:**
- Isolated execution (git worktrees, patches)
- Parallel execution
- Streaming results

**Cons:**
- File/code-based (not voice-optimized)
- No real-time voice coordination

### 3. Session Message Passing (OpenClaw)
```
Agent A → sessions_send → Agent B (different channel/topic)
        → message tool → Telegram/Slack/etc.
```
**Pros:**
- Channel-agnostic (Telegram, Slack, WhatsApp, etc.)
- Persistent context per session
- No shared state required

**Cons:**
- No built-in voice pipeline
- Coordination is message-based (not real-time voice)

### 4. Room-Based Handoff (LiveKit Agents)
```
Agent A → handoff tool → Agent B joins room
        → LiveKit data channels
```
**Pros:**
- Real-time voice/video handoffs
- Built-in turn detection
- WebRTC transport

**Cons:**
- Requires LiveKit infrastructure
- Room-centric (not multi-channel like OpenClaw)

---

## Real-Time Voice Conversation Handling

### Key Requirements
1. **VAD (Voice Activity Detection):** Detect when user starts/stops speaking
2. **STT (Speech-to-Text):** Streaming transcription
3. **LLM:** Generate response (with tool use)
4. **TTS (Text-to-Speech):** Synthesize speech
5. **Turn Detection:** Decide when to speak vs. listen
6. **Interruption Handling:** Stop speaking if user interrupts
7. **Buffering:** Pre-buffer audio to reduce latency

### How Each Tool Handles This

#### Pi (oh-my-pi)
- ❌ **Not designed for real-time voice**
- Could shell out to external STT/TTS tools
- No built-in VAD, turn detection, or interruption handling
- Terminal-bound (no WebRTC)

#### Stimm
- ✅ **Full real-time voice pipeline**
- VoiceAgent handles VAD → STT → fast LLM → TTS
- Supervisor runs in parallel (doesn't block voice loop)
- Pre-TTS buffering (configurable levels)
- Turn detection via LiveKit Agents
- Interruption handling built-in

#### TEN Framework
- ✅ **Full real-time voice pipeline**
- Extension modules: TEN VAD, STT (Deepgram), LLM (OpenAI), TTS (ElevenLabs)
- TEN Turn Detection for full-duplex
- Visual designer for configuring pipeline
- Agora/LiveKit for WebRTC transport

#### LiveKit Agents
- ✅ **Full real-time voice pipeline**
- Built-in STT-LLM-TTS pipeline abstractions
- State-of-the-art turn detection
- Interruption handling
- WebRTC + telephony support

#### OpenClaw
- ⚠️ **Voice support via nodes (macOS/iOS/Android)**
- Voice Wake + Talk Mode (ElevenLabs)
- Not WebRTC-based (uses node invocation)
- No built-in turn detection or interruption handling
- Could integrate with LiveKit/Twilio for real-time voice

---

## Recommendations

### For Voice-First MVP (Browser/Phone)
**→ Stimm or LiveKit Agents**

**Why:**
- Built for real-time voice
- WebRTC transport (works in browser, native apps, SIP/phone)
- Turn detection + interruption handling built-in
- Dual-agent pattern (Stimm) or handoff pattern (LiveKit) for coordination

**Trade-offs:**
- Python/TypeScript only (not as language-agnostic as Pi)
- Requires LiveKit infrastructure
- No multi-channel support (no Telegram, Slack, etc.)

### For Multi-Channel Voice Agent (Telegram + Voice)
**→ OpenClaw + LiveKit integration**

**Why:**
- OpenClaw handles multi-channel (Telegram, WhatsApp, Slack, etc.)
- Integrate LiveKit Agents for real-time voice
- Use OpenClaw's session management for coordination
- Best of both worlds: multi-channel + real-time voice

**Trade-offs:**
- More integration work (two systems)
- Need to bridge OpenClaw sessions ↔ LiveKit rooms

### For Terminal-Based Coding Agent
**→ Pi (oh-my-pi)**

**Why:**
- Terminal-native
- Rich toolset (LSP, browser, Python, SSH)
- Hashline edits (no patch failures)
- Session branching, compaction, memory

**Trade-offs:**
- Not voice-optimized
- Terminal-bound (no WebRTC or phone support)

### For Multimodal (Voice + Avatar + Video)
**→ TEN Framework**

**Why:**
- Built for multimodal (voice, video, avatars, vision)
- Visual designer (TMAN)
- Production examples (lip sync avatars, doodler, etc.)
- Low latency

**Trade-offs:**
- Extension-based (less flexible than tool-based)
- No multi-channel support

---

## Key Insights

### 1. Pi is NOT a voice agent harness
Pi (oh-my-pi) is a **terminal-based coding agent** with a tool harness. It's optimized for file/code manipulation, not real-time voice conversations. While it has excellent multi-agent coordination (task tool), that coordination is file/code-based, not conversational.

### 2. Stimm is purpose-built for voice
Stimm solves the exact problem of **dual-agent voice orchestration**: fast conversational agent + deep reasoning supervisor. It's built on LiveKit Agents and is voice-first.

### 3. TEN is multimodal, not general-purpose
TEN Framework is optimized for **real-time multimodal agents** (voice + video + avatars + vision). It's not a general-purpose agent harness like OpenClaw.

### 4. OpenClaw is unique in multi-channel support
OpenClaw's strength is **multi-channel support** (WhatsApp, Telegram, Slack, Discord, etc.) with agent coordination via `sessions_send`. It's not voice-native, but could integrate with LiveKit/Twilio for real-time voice.

### 5. No direct "OpenClaw forks" for voice
None of these are "OpenClaw forks" — they're separate projects solving different problems. OpenClaw's architecture (Gateway + channels + nodes + sessions) is unique.

---

## Next Steps

### If Building Voice-First MVP:
1. **Start with Stimm or LiveKit Agents** for real-time voice foundation
2. **Use dual-agent pattern** (fast + supervisor) for coordination
3. **Deploy to LiveKit Cloud** for managed infrastructure
4. **Consider OpenClaw integration** if multi-channel support is needed later

### If Building Multi-Channel Agent:
1. **Use OpenClaw** for multi-channel foundation
2. **Integrate LiveKit Agents** for real-time voice (bridge sessions ↔ rooms)
3. **Use `sessions_send`** for agent coordination
4. **Deploy Voice Wake/Talk Mode** for voice UI

### If Building Coding Agent:
1. **Use Pi (oh-my-pi)** as foundation
2. **Fork for custom workflows** if needed
3. **Deploy as background service** (not daemon)
4. **Consider voice as trigger** (not primary interface)

---

## References

- **oh-my-pi:** https://github.com/can1357/oh-my-pi
- **pi-mono:** https://github.com/badlogic/pi-mono
- **Stimm:** https://github.com/stimm-ai/stimm
- **TEN Framework:** https://github.com/TEN-framework/ten-framework
- **LiveKit Agents:** https://docs.livekit.io/agents/
- **OpenClaw:** https://github.com/openclaw/openclaw
- **Voice Agent Topic (GitHub):** https://github.com/topics/voice-agent

---

**Research completed:** 2026-02-27  
**Researcher:** Chewie (subagent)  
**Output location:** `~/clawd/projects/voice-agent-mvp/research/pi-alternatives-research.md`
