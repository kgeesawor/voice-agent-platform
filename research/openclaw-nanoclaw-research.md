# OpenClaw & NanoClaw: Real-Time Voice Agent Research

**Date:** 2026-02-27  
**Purpose:** Evaluate platforms for real-time voice agent MVP  
**Status:** Research Complete

---

## Executive Summary

| Aspect | OpenClaw | NanoClaw |
|--------|----------|----------|
| **Maturity** | Production-ready, ~500k LOC | Lightweight alternative, ~few k LOC |
| **Voice Support** | ✅ Native (Talk Mode, Voice Wake, Voice Call plugin) | ❌ No native voice (text-focused) |
| **Real-time Capability** | ✅ ElevenLabs streaming, Discord voice, telephony | ❌ Not designed for voice |
| **Multi-Agent** | ✅ Full routing, sub-agents, isolated workspaces | ⚠️ Agent swarms (newer feature) |
| **Telephony** | ✅ Twilio/Telnyx/Plivo via plugin | ❌ Not supported |
| **WebRTC** | ⚠️ Discord voice only (not generic WebRTC) | ❌ Not supported |
| **Container Isolation** | Application-level (pairing, allowlists) | OS-level (Docker/Apple Container) |

**Recommendation:** OpenClaw is the clear choice for voice agent systems. NanoClaw prioritizes simplicity and security over voice capabilities.

---

## 1. OpenClaw Architecture

### 1.1 Core Architecture

```
Channels (WhatsApp/Telegram/Discord/Slack/Signal/etc.)
                    │
                    ▼
         ┌──────────────────────┐
         │       Gateway        │
         │   (Control Plane)    │
         │  ws://127.0.0.1:18789│
         └──────────┬───────────┘
                    │
    ┌───────────────┼───────────────┐
    │               │               │
    ▼               ▼               ▼
 Pi Agent       CLI/WebChat     Nodes
  (RPC)         (Clients)    (macOS/iOS/Android)
```

**Key Components:**
- **Gateway**: Single long-lived WebSocket control plane
- **Nodes**: Device connectors (macOS/iOS/Android) with camera, screen, location, TTS
- **Sessions**: Per-channel/group conversation state with pruning
- **Canvas**: Agent-driven visual workspace with A2UI

### 1.2 Voice Capabilities (Native)

#### Voice Wake (Global Wake Words)
- Configurable wake words owned by Gateway
- Stored at `~/.openclaw/settings/voicewake.json`
- Protocol: `voicewake.get`, `voicewake.set` methods
- Broadcast to all nodes (macOS/iOS/Android)

#### Talk Mode (Continuous Voice Conversation)
```
Loop: Listen → Transcribe → Send to Model → TTS Playback
```

**Features:**
- ElevenLabs streaming TTS (eleven_v3 model)
- Interrupt-on-speech (stops playback when user talks)
- Voice directive prefixes for dynamic voice switching
- PCM streaming formats (pcm_44100 macOS/iOS, pcm_24000 Android)
- Low-latency AudioTrack streaming on Android

**Configuration (`~/.openclaw/openclaw.json`):**
```json5
{
  talk: {
    voiceId: "elevenlabs_voice_id",
    modelId: "eleven_v3",
    outputFormat: "mp3_44100_128",
    apiKey: "elevenlabs_api_key",
    interruptOnSpeech: true,
  },
}
```

#### Audio Transcription
- **Providers:** OpenAI (gpt-4o-mini-transcribe), Deepgram (nova-3), Mistral (voxtral-mini), Groq
- **Local CLIs:** sherpa-onnx-offline, whisper-cli (whisper.cpp), whisper (Python)
- Auto-detection in order: Local CLIs → Gemini → Provider keys
- Scope gating for group vs direct chats

### 1.3 Voice Call Plugin (Telephony)

**Providers:**
- Twilio (Programmable Voice + Media Streams)
- Telnyx (Call Control v2)
- Plivo (Voice API + XML transfer + GetInput speech)
- Mock (dev/testing)

**Features:**
- Outbound notifications and multi-turn conversations
- Inbound call handling with allowlists
- Media streaming (WebSocket-based audio)
- TTS via ElevenLabs or OpenAI for call audio

**Configuration:**
```json5
{
  plugins: {
    entries: {
      "voice-call": {
        config: {
          provider: "twilio",
          fromNumber: "+15550001234",
          toNumber: "+15550005678",
          twilio: { accountSid: "...", authToken: "..." },
          streaming: {
            enabled: true,
            streamPath: "/voice/stream",
          },
          outbound: { defaultMode: "conversation" },
        },
      },
    },
  },
}
```

**CLI:**
```bash
openclaw voicecall call --to "+15555550123" --message "Hello"
openclaw voicecall continue --call-id <id> --message "Any questions?"
openclaw voicecall speak --call-id <id> --message "One moment"
openclaw voicecall end --call-id <id>
```

### 1.4 Discord Voice Channels

OpenClaw supports Discord voice with:
- DAVE encryption (end-to-end)
- Auto-join configured channels
- Per-channel TTS configuration
- Voice receive with decryption recovery

```json5
{
  channels: {
    discord: {
      voice: {
        enabled: true,
        autoJoin: [{ guildId: "...", channelId: "..." }],
        daveEncryption: true,
        tts: { provider: "openai", openai: { voice: "alloy" } },
      },
    },
  },
}
```

---

## 2. Multi-Agent Coordination (OpenClaw)

### 2.1 Multi-Agent Routing

Each agent has isolated:
- **Workspace** (files, AGENTS.md, SOUL.md, persona rules)
- **State directory** (`agentDir`) for auth profiles
- **Session store** under `~/.openclaw/agents/<agentId>/sessions`

**Routing Rules (most-specific wins):**
1. `peer` match (exact DM/group/channel id)
2. `parentPeer` match (thread inheritance)
3. `guildId + roles` (Discord role routing)
4. `guildId` / `teamId`
5. `accountId` match
6. Channel-level fallback
7. Default agent

### 2.2 Sub-Agents

**Session key format:** `agent:<agentId>:subagent:<uuid>`

**Features:**
- Parallel task execution
- Configurable nesting depth (max 2 levels for orchestrator pattern)
- Auto-archive after completion
- Thread-bound sessions (Discord)
- Cascade stop (killing parent stops children)

**Spawn example:**
```python
sessions_spawn(
  task: "Research competitors",
  model: "anthropic/claude-sonnet-4-5",
  label: "research-worker",
  runTimeoutSeconds: 300,
  thread: True,
  mode: "session"
)
```

### 2.3 Agent Communication

| Depth | Session Key | Role | Can Spawn? |
|-------|-------------|------|------------|
| 0 | `agent:<id>:main` | Main agent | Always |
| 1 | `agent:<id>:subagent:<uuid>` | Orchestrator | If maxSpawnDepth >= 2 |
| 2 | `agent:<id>:subagent:<uuid>:subagent:<uuid>` | Leaf worker | Never |

---

## 3. NanoClaw Overview

### 3.1 Philosophy

NanoClaw is a **lightweight alternative** focused on:
- **Simplicity:** Single process, few source files
- **Security by isolation:** Agents run in Linux containers (Docker/Apple Container)
- **Bespoke customization:** No config files, modify code directly
- **AI-native:** Claude Code guides setup, debugging, customization

### 3.2 Architecture

```
WhatsApp (Baileys) → SQLite → Polling Loop → Container (Claude Agent SDK) → Response
```

**Key files:**
- `src/index.ts` - Orchestrator
- `src/channels/whatsapp.ts` - WhatsApp connection
- `src/container-runner.ts` - Container spawning
- `src/task-scheduler.ts` - Scheduled tasks
- `groups/*/CLAUDE.md` - Per-group memory

### 3.3 Features

| Feature | Status |
|---------|--------|
| WhatsApp | ✅ Native |
| Telegram | Via skill (/add-telegram) |
| Discord/Slack | Via skills |
| Signal | Via skill |
| Voice/TTS | ❌ Not supported |
| Telephony | ❌ Not supported |
| Container isolation | ✅ Docker/Apple Container |
| Agent Swarms | ✅ First to support |
| Memory (CLAUDE.md) | ✅ Per-group |
| Scheduled tasks | ✅ Native |
| Web access | ✅ Search + fetch |

### 3.4 Key Differences from OpenClaw

| Aspect | OpenClaw | NanoClaw |
|--------|----------|----------|
| **Codebase** | ~500k LOC, 70+ deps | ~few k LOC, minimal deps |
| **Security Model** | Application-level (allowlists) | OS-level (containers) |
| **Configuration** | JSON5 config files | Code modifications |
| **Customization** | Config + skills | Claude Code modifies code |
| **Runtime** | Node.js (single process) | Node.js + container per agent |
| **Voice** | ✅ Full support | ❌ Not designed for voice |

---

## 4. Voice Integration Options

### 4.1 STT Providers (Speech-to-Text)

| Provider | Model | Latency | Quality | Cost |
|----------|-------|---------|---------|------|
| **OpenAI** | gpt-4o-mini-transcribe | ~500ms | High | $0.006/min |
| **OpenAI** | gpt-4o-transcribe | ~800ms | Very High | $0.012/min |
| **Deepgram** | nova-3 | ~300ms | High | $0.0043/min |
| **Groq** | whisper-large-v3-turbo | ~200ms | High | Free tier |
| **Local** | whisper.cpp | Varies | High | Free (compute) |
| **Local** | sherpa-onnx | ~100ms | Good | Free (compute) |

### 4.2 TTS Providers (Text-to-Speech)

| Provider | Model | Latency | Quality | Notes |
|----------|-------|---------|---------|-------|
| **ElevenLabs** | eleven_v3 | Streaming | Excellent | OpenClaw default |
| **ElevenLabs** | eleven_multilingual_v2 | Streaming | Excellent | Multi-language |
| **OpenAI** | tts-1 | ~500ms | Good | Simple integration |
| **OpenAI** | gpt-4o-mini-tts | ~300ms | Very Good | Newer model |
| **Edge TTS** | Various | Slow | Good | Free, not for telephony |

### 4.3 Real-Time Protocols

| Protocol | OpenClaw Support | Use Case |
|----------|-----------------|----------|
| **WebSocket (Twilio Media Streams)** | ✅ Voice Call plugin | Telephony |
| **Discord Voice (Opus/DAVE)** | ✅ Native | Discord bots |
| **WebRTC** | ❌ Not native | Browser-based calls |
| **SIP/PSTN** | ✅ Via Twilio/Telnyx/Plivo | Telephony |

### 4.4 Telephony Integration Patterns

**Pattern 1: Outbound Notification**
```
Agent → Voice Call Plugin → Twilio → Phone Call → TTS Message
```

**Pattern 2: Inbound Conversation**
```
Phone Call → Twilio Webhook → Voice Call Plugin → STT → Agent → TTS → Caller
```

**Pattern 3: Multi-turn Voice**
```
User speaks → STT → Agent processes → TTS streams back → Loop
```

---

## 5. Recommendations for Voice Agent MVP

### 5.1 Platform Choice

**Use OpenClaw** for:
- Production voice agents with telephony
- Multi-channel deployment (WhatsApp + Telegram + Discord + Phone)
- Sophisticated multi-agent orchestration
- Native TTS/STT integration

**Consider NanoClaw** for:
- Text-only assistants with high security requirements
- Simple use cases where container isolation matters more than features
- Rapid prototyping with minimal dependencies

### 5.2 Recommended Stack

```
┌─────────────────────────────────────────────────┐
│                   OpenClaw Gateway              │
├─────────────────────────────────────────────────┤
│  Voice Wake    │  Talk Mode   │  Voice Call    │
│  (Wake words)  │  (ElevenLabs)│  (Telephony)   │
├─────────────────────────────────────────────────┤
│           Multi-Agent Routing                   │
│     (Isolated workspaces + sub-agents)          │
├─────────────────────────────────────────────────┤
│  STT: Deepgram nova-3 (low latency)            │
│  TTS: ElevenLabs eleven_v3 (streaming)         │
│  Telephony: Twilio (most mature)               │
└─────────────────────────────────────────────────┘
```

### 5.3 Voice Pipeline Configuration

**Optimal low-latency setup:**
```json5
{
  // STT: Deepgram for speed
  tools: {
    media: {
      audio: {
        enabled: true,
        models: [
          { provider: "deepgram", model: "nova-3" },
          { provider: "openai", model: "gpt-4o-mini-transcribe" }
        ],
      },
    },
  },
  
  // TTS: ElevenLabs streaming
  talk: {
    voiceId: "pMsXgVXv3BLzUgSXRplE",
    modelId: "eleven_v3",
    outputFormat: "pcm_44100",
    interruptOnSpeech: true,
  },
  
  // Telephony: Twilio with streaming
  plugins: {
    entries: {
      "voice-call": {
        config: {
          provider: "twilio",
          streaming: { enabled: true },
          tts: {
            provider: "elevenlabs",
            elevenlabs: { voiceId: "...", modelId: "eleven_v3" },
          },
        },
      },
    },
  },
}
```

### 5.4 Missing Capabilities / Gaps

| Gap | Workaround |
|-----|------------|
| **Generic WebRTC** | Use Twilio or build custom integration |
| **Browser-based calls** | WebChat + browser WebRTC bridge (custom) |
| **Real-time audio streaming to model** | OpenAI Realtime API (not yet integrated) |
| **Voice activity detection** | Use Talk Mode's silence detection |

---

## 6. Additional Resources

### OpenClaw Documentation
- [Getting Started](https://docs.openclaw.ai/start/getting-started)
- [Talk Mode](https://docs.openclaw.ai/nodes/talk)
- [Voice Wake](https://docs.openclaw.ai/nodes/voicewake)
- [Voice Call Plugin](https://docs.openclaw.ai/plugins/voice-call)
- [Multi-Agent Routing](https://docs.openclaw.ai/concepts/multi-agent)
- [Sub-Agents](https://docs.openclaw.ai/tools/subagents)

### NanoClaw
- [GitHub Repository](https://github.com/qwibitai/nanoclaw)
- [Website](https://nanoclaw.dev)

### Provider Documentation
- [ElevenLabs Streaming](https://elevenlabs.io/docs/api-reference/streaming)
- [Deepgram Nova-3](https://developers.deepgram.com/docs/nova-3)
- [Twilio Media Streams](https://www.twilio.com/docs/voice/media-streams)
- [OpenAI Realtime API](https://platform.openai.com/docs/guides/realtime)

---

## Appendix: Quick Reference

### OpenClaw Voice Commands

```bash
# Talk mode (macOS menu bar)
# Click "Talk" to enter/exit

# Voice call
openclaw voicecall call --to "+15551234567" --message "Hello!"

# Check voice call status
openclaw voicecall status --call-id <id>

# Manage wake words
openclaw config set talk.triggers '["hey claude", "assistant"]'
```

### OpenClaw Multi-Agent Commands

```bash
# Add new agent
openclaw agents add coding

# List agents with bindings
openclaw agents list --bindings

# Spawn sub-agent (from within agent)
/subagents spawn coding "Review this PR" --model anthropic/claude-sonnet-4-5

# List sub-agents
/subagents list
```
