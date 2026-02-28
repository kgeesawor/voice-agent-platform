# Voice Agent Platform — Interface Contracts

**Version:** 1.0  
**Last Updated:** 2026-02-27  
**Status:** Production Specification  
**Related:** ADR-001, ADR-002, ADR-003, data-architecture.md

---

## Table of Contents

1. [Overview](#1-overview)
2. [Voice Pipeline ↔ Coordination Layer](#2-voice-pipeline--coordination-layer)
3. [Coordination Layer ↔ Agent Pool](#3-coordination-layer--agent-pool)
4. [Agent Pool ↔ Data Layer](#4-agent-pool--data-layer)
5. [Supervisor Dashboard ↔ Backend](#5-supervisor-dashboard--backend)
6. [Telephony ↔ Voice Pipeline](#6-telephony--voice-pipeline)
7. [Common Types](#7-common-types)
8. [Error Handling](#8-error-handling)
9. [Versioning & Compatibility](#9-versioning--compatibility)

---

## 1. Overview

### Architecture Diagram

```
┌────────────────┐
│   Telephony    │ (Jambonz/LiveKit)
│   (PSTN/WebRTC)│
└────────┬───────┘
         │ #6
         ▼
┌────────────────┐
│ Voice Pipeline │ (STT/TTS/VAD)
│ (Streaming)    │
└────────┬───────┘
         │ #2
         ▼
┌────────────────┐
│  Coordination  │ (OpenClaw Gateway)
│     Layer      │
└────────┬───────┘
         │ #3
         ▼
┌────────────────┐
│   Agent Pool   │ (Voice Agents)
└────────┬───────┘
         │ #4
         ▼
┌────────────────┐
│   Data Layer   │ (PostgreSQL/Redis)
└────────────────┘
         ▲
         │ #5
┌────────┴───────┐
│   Supervisor   │ (Dashboard)
│   Dashboard    │
└────────────────┘
```

### Protocol Selection

| Boundary | Protocol | Rationale |
|----------|----------|-----------|
| Telephony ↔ Voice Pipeline | **WebSocket** (audio) + **REST** (control) | Real-time audio streaming |
| Voice Pipeline ↔ Coordination | **gRPC** (bidirectional streaming) | Low latency, streaming, strongly typed |
| Coordination ↔ Agent Pool | **gRPC** | Internal RPC, type safety |
| Agent Pool ↔ Data Layer | **PostgreSQL wire protocol** + **Redis protocol** | Standard database drivers |
| Supervisor ↔ Backend | **WebSocket** (events) + **REST** (commands) | Real-time dashboard updates |

### Design Principles

1. **Streaming-first:** Audio and responses flow in chunks, not batches
2. **Request IDs:** Every operation has a unique `requestId` for tracing
3. **Versioning:** All interfaces include `version` field for evolution
4. **Error codes:** Structured errors with machine-readable codes
5. **Observability:** Timestamps, latencies, and metadata for monitoring

---

## 2. Voice Pipeline ↔ Coordination Layer

**Purpose:** Stream audio to/from voice pipeline, deliver transcripts, receive agent responses

**Protocol:** gRPC with bidirectional streaming

### 2.1 gRPC Service Definition

```protobuf
syntax = "proto3";

package voice_pipeline;

// Core voice pipeline service
service VoicePipeline {
  // Bidirectional audio stream for real-time conversation
  rpc StreamConversation(stream AudioFrame) returns (stream ConversationEvent);
  
  // Get pipeline status and metrics
  rpc GetStatus(StatusRequest) returns (PipelineStatus);
  
  // Configure pipeline settings mid-call
  rpc UpdateConfig(ConfigUpdate) returns (ConfigUpdateResponse);
}

// Audio frame from caller or to be played
message AudioFrame {
  string session_id = 1;
  bytes audio_data = 2;           // Opus/PCM encoded
  AudioMetadata metadata = 3;
  int64 timestamp_ms = 4;
}

message AudioMetadata {
  AudioCodec codec = 1;
  int32 sample_rate = 2;          // 16000, 24000, 48000
  int32 channels = 3;             // 1 (mono) or 2 (stereo)
  int32 bitrate_kbps = 4;
}

enum AudioCodec {
  AUDIO_CODEC_UNSPECIFIED = 0;
  OPUS = 1;
  PCM_16 = 2;
  MULAW = 3;
}

// Events streamed back to coordination layer
message ConversationEvent {
  string session_id = 1;
  int64 timestamp_ms = 2;
  string request_id = 3;
  
  oneof event {
    TranscriptEvent transcript = 4;
    TTSAudioEvent tts_audio = 5;
    VADEvent vad = 6;
    ErrorEvent error = 7;
    MetricsEvent metrics = 8;
  }
}

message TranscriptEvent {
  string text = 1;
  bool is_final = 2;              // true when utterance complete
  float confidence = 3;           // 0.0-1.0
  string language = 4;            // ISO 639-1 code
  int32 duration_ms = 5;          // Audio duration that produced this
  
  // Timing info for lip-sync
  repeated WordTiming word_timings = 6;
}

message WordTiming {
  string word = 1;
  int32 start_ms = 2;
  int32 end_ms = 3;
}

message TTSAudioEvent {
  bytes audio_data = 1;           // Chunk of synthesized speech
  AudioMetadata metadata = 2;
  string text_chunk = 3;          // Text that generated this audio
  bool is_final = 4;              // Last chunk of current response
  int32 sequence_number = 5;      // For ordering
}

message VADEvent {
  VADState state = 1;
  float confidence = 2;           // 0.0-1.0
  int64 timestamp_ms = 3;
}

enum VADState {
  VAD_STATE_UNSPECIFIED = 0;
  SPEECH_STARTED = 1;
  SPEECH_ONGOING = 2;
  SPEECH_ENDED = 3;
  SILENCE = 4;
}

message ErrorEvent {
  ErrorCode code = 1;
  string message = 2;
  string component = 3;           // "stt", "tts", "vad"
  map<string, string> metadata = 4;
}

enum ErrorCode {
  ERROR_CODE_UNSPECIFIED = 0;
  STT_TIMEOUT = 1;
  TTS_SYNTHESIS_FAILED = 2;
  AUDIO_CODEC_UNSUPPORTED = 3;
  RATE_LIMIT_EXCEEDED = 4;
  INTERNAL_ERROR = 5;
}

message MetricsEvent {
  PipelineMetrics metrics = 1;
}

message PipelineMetrics {
  int32 stt_latency_ms = 1;
  int32 tts_latency_ms = 2;
  int32 end_to_end_latency_ms = 3;
  int32 audio_buffer_size = 4;
  float cpu_usage_percent = 5;
  float gpu_usage_percent = 6;
}

// Pipeline status query
message StatusRequest {
  string session_id = 1;
}

message PipelineStatus {
  PipelineState state = 1;
  PipelineMetrics current_metrics = 2;
  PipelineConfig config = 3;
  int64 uptime_ms = 4;
}

enum PipelineState {
  PIPELINE_STATE_UNSPECIFIED = 0;
  INITIALIZING = 1;
  READY = 2;
  PROCESSING = 3;
  ERROR = 4;
  SHUTTING_DOWN = 5;
}

message PipelineConfig {
  string stt_model = 1;           // "faster-whisper-large-v3"
  string tts_voice = 2;           // "en_US-amy-medium"
  float vad_sensitivity = 3;      // 0.0-1.0
  bool interruption_enabled = 4;
  int32 max_turn_duration_sec = 5;
}

// Mid-call config update
message ConfigUpdate {
  string session_id = 1;
  string request_id = 2;
  
  optional float vad_sensitivity = 3;
  optional bool interruption_enabled = 4;
  optional string tts_voice = 5;  // Change voice mid-call
}

message ConfigUpdateResponse {
  bool success = 1;
  string message = 2;
}
```

### 2.2 TypeScript Client Interface

```typescript
/**
 * Voice Pipeline Client for Coordination Layer
 */
export interface VoicePipelineClient {
  /**
   * Start bidirectional audio streaming session
   */
  streamConversation(
    sessionId: string,
    audioStream: AsyncIterator<AudioFrame>
  ): AsyncIterator<ConversationEvent>;
  
  /**
   * Get current pipeline status
   */
  getStatus(sessionId: string): Promise<PipelineStatus>;
  
  /**
   * Update pipeline configuration mid-call
   */
  updateConfig(update: ConfigUpdate): Promise<ConfigUpdateResponse>;
}

// TypeScript types matching protobuf
export interface AudioFrame {
  sessionId: string;
  audioData: Uint8Array;
  metadata: AudioMetadata;
  timestampMs: number;
}

export interface AudioMetadata {
  codec: AudioCodec;
  sampleRate: number;
  channels: number;
  bitrateKbps: number;
}

export enum AudioCodec {
  OPUS = 'opus',
  PCM_16 = 'pcm_16',
  MULAW = 'mulaw',
}

export type ConversationEvent = 
  | { type: 'transcript'; data: TranscriptEvent }
  | { type: 'tts_audio'; data: TTSAudioEvent }
  | { type: 'vad'; data: VADEvent }
  | { type: 'error'; data: ErrorEvent }
  | { type: 'metrics'; data: MetricsEvent };

export interface TranscriptEvent {
  sessionId: string;
  text: string;
  isFinal: boolean;
  confidence: number;
  language: string;
  durationMs: number;
  wordTimings?: WordTiming[];
  timestampMs: number;
  requestId: string;
}

export interface TTSAudioEvent {
  sessionId: string;
  audioData: Uint8Array;
  metadata: AudioMetadata;
  textChunk: string;
  isFinal: boolean;
  sequenceNumber: number;
  timestampMs: number;
  requestId: string;
}

export interface VADEvent {
  sessionId: string;
  state: VADState;
  confidence: number;
  timestampMs: number;
  requestId: string;
}

export enum VADState {
  SPEECH_STARTED = 'speech_started',
  SPEECH_ONGOING = 'speech_ongoing',
  SPEECH_ENDED = 'speech_ended',
  SILENCE = 'silence',
}
```

### 2.3 Usage Example

```typescript
// Coordination layer consuming voice pipeline
const pipeline = new VoicePipelineClient('grpc://voice-pipeline:50051');

async function handleCall(sessionId: string, audioInput: AsyncIterator<Buffer>) {
  // Convert raw audio to frames
  const audioFrames = audioInput.map(chunk => ({
    sessionId,
    audioData: chunk,
    metadata: {
      codec: AudioCodec.OPUS,
      sampleRate: 16000,
      channels: 1,
      bitrateKbps: 16,
    },
    timestampMs: Date.now(),
  }));
  
  // Start streaming
  const events = pipeline.streamConversation(sessionId, audioFrames);
  
  for await (const event of events) {
    switch (event.type) {
      case 'transcript':
        if (event.data.isFinal) {
          // Send to agent for processing
          await agent.processUtterance(sessionId, event.data.text);
        }
        break;
      
      case 'tts_audio':
        // Stream to telephony
        await telephony.sendAudio(sessionId, event.data.audioData);
        break;
      
      case 'vad':
        if (event.data.state === VADState.SPEECH_STARTED) {
          // User interrupted — cancel TTS
          await pipeline.updateConfig({
            sessionId,
            requestId: uuid(),
            interruptionEnabled: true,
          });
        }
        break;
      
      case 'error':
        logger.error('Pipeline error', event.data);
        await handlePipelineError(sessionId, event.data);
        break;
    }
  }
}
```

---

## 3. Coordination Layer ↔ Agent Pool

**Purpose:** Dispatch tasks to agents, receive streaming responses, manage agent lifecycle

**Protocol:** gRPC for RPC, message queue for async tasks

### 3.1 gRPC Service Definition

```protobuf
syntax = "proto3";

package agent_pool;

service AgentPool {
  // Dispatch task to appropriate agent
  rpc DispatchTask(TaskRequest) returns (TaskResponse);
  
  // Stream agent response (for real-time voice)
  rpc StreamAgentResponse(TaskRequest) returns (stream AgentResponseChunk);
  
  // Request agent handoff
  rpc HandoffAgent(HandoffRequest) returns (HandoffResponse);
  
  // Check agent availability
  rpc GetAgentStatus(AgentStatusRequest) returns (AgentStatus);
  
  // Terminate agent session
  rpc TerminateSession(TerminateRequest) returns (TerminateResponse);
}

message TaskRequest {
  string request_id = 1;
  string session_id = 2;
  string user_id = 3;
  
  // Task data
  TaskType task_type = 4;
  string user_input = 5;          // Transcript or text
  
  // Context from previous turns
  ConversationContext context = 6;
  
  // Routing hints
  optional string preferred_agent = 7;
  int32 timeout_seconds = 8;
  
  // Metadata
  map<string, string> metadata = 9;
  int64 timestamp_ms = 10;
}

enum TaskType {
  TASK_TYPE_UNSPECIFIED = 0;
  TRIAGE = 1;                     // Initial routing
  BOOKING = 2;
  NEGOTIATION = 3;
  INFORMATION = 4;
  ESCALATION = 5;
}

message ConversationContext {
  repeated Message message_history = 1;
  string current_intent = 2;
  map<string, string> entities = 3;
  string emotional_state = 4;     // "calm", "frustrated", "urgent"
  repeated string active_constraints = 5;
}

message Message {
  string role = 1;                // "user", "assistant", "system"
  string content = 2;
  int64 timestamp_ms = 3;
}

message TaskResponse {
  string request_id = 1;
  bool success = 2;
  
  oneof result {
    AgentOutput output = 3;
    ErrorDetail error = 4;
  }
  
  // Agent that handled this
  string agent_id = 5;
  
  // Performance metrics
  int32 processing_time_ms = 6;
  int32 tokens_used = 7;
}

message AgentOutput {
  string text_response = 1;
  
  // Tool calls made by agent
  repeated ToolInvocation tool_calls = 2;
  
  // Next action recommendation
  NextAction next_action = 3;
  
  // Updated context
  ConversationContext updated_context = 4;
}

message ToolInvocation {
  string tool_name = 1;
  string tool_params_json = 2;    // JSON-encoded parameters
  string result_json = 3;         // JSON-encoded result
  int32 execution_time_ms = 4;
  bool success = 5;
}

message NextAction {
  ActionType action = 1;
  optional string target_agent = 2;
  optional string reason = 3;
}

enum ActionType {
  ACTION_TYPE_UNSPECIFIED = 0;
  CONTINUE = 1;                   // Same agent continues
  HANDOFF = 2;                    // Transfer to another agent
  ESCALATE_HUMAN = 3;             // Supervisor intervention
  END_SESSION = 4;
}

// Streaming response
message AgentResponseChunk {
  string request_id = 1;
  int32 sequence_number = 2;
  
  oneof chunk {
    TextChunk text = 3;
    ToolCallChunk tool_call = 4;
    ThinkingChunk thinking = 5;   // For observability
    FinalChunk final = 6;
  }
}

message TextChunk {
  string content = 1;
  bool sentence_boundary = 2;     // For TTS chunking
}

message ToolCallChunk {
  string tool_name = 1;
  string params_partial_json = 2;
  bool complete = 3;
}

message ThinkingChunk {
  string thought = 1;             // Agent's reasoning (for dashboard)
}

message FinalChunk {
  NextAction next_action = 1;
  ConversationContext updated_context = 2;
  int32 total_tokens = 3;
}

// Agent handoff
message HandoffRequest {
  string request_id = 1;
  string session_id = 2;
  string from_agent = 3;
  string to_agent = 4;
  string reason = 5;
  ConversationContext context = 6;
  optional string audio_announcement = 7;  // What to say during transfer
}

message HandoffResponse {
  bool success = 1;
  string message = 2;
  string new_agent_id = 3;
}

// Agent status
message AgentStatusRequest {
  optional string agent_id = 1;   // Specific agent or all if empty
}

message AgentStatus {
  string agent_id = 1;
  AgentState state = 2;
  int32 active_sessions = 3;
  int32 queue_depth = 4;
  float avg_response_time_ms = 5;
  int64 uptime_ms = 6;
}

enum AgentState {
  AGENT_STATE_UNSPECIFIED = 0;
  IDLE = 1;
  BUSY = 2;
  OVERLOADED = 3;
  ERROR = 4;
  OFFLINE = 5;
}

// Termination
message TerminateRequest {
  string request_id = 1;
  string session_id = 2;
  string reason = 3;
}

message TerminateResponse {
  bool success = 1;
  string session_summary = 2;
}

message ErrorDetail {
  string code = 1;
  string message = 2;
  map<string, string> details = 3;
}
```

### 3.2 TypeScript Client Interface

```typescript
/**
 * Agent Pool Client for Coordination Layer
 */
export interface AgentPoolClient {
  /**
   * Dispatch task to agent (blocking)
   */
  dispatchTask(request: TaskRequest): Promise<TaskResponse>;
  
  /**
   * Stream agent response chunks (for real-time voice)
   */
  streamAgentResponse(request: TaskRequest): AsyncIterator<AgentResponseChunk>;
  
  /**
   * Request agent handoff
   */
  handoffAgent(request: HandoffRequest): Promise<HandoffResponse>;
  
  /**
   * Get agent status
   */
  getAgentStatus(agentId?: string): Promise<AgentStatus[]>;
  
  /**
   * Terminate session
   */
  terminateSession(sessionId: string, reason: string): Promise<TerminateResponse>;
}

export interface TaskRequest {
  requestId: string;
  sessionId: string;
  userId: string;
  taskType: TaskType;
  userInput: string;
  context: ConversationContext;
  preferredAgent?: string;
  timeoutSeconds: number;
  metadata: Record<string, string>;
  timestampMs: number;
}

export enum TaskType {
  TRIAGE = 'triage',
  BOOKING = 'booking',
  NEGOTIATION = 'negotiation',
  INFORMATION = 'information',
  ESCALATION = 'escalation',
}

export interface ConversationContext {
  messageHistory: Message[];
  currentIntent: string;
  entities: Record<string, string>;
  emotionalState: 'calm' | 'frustrated' | 'urgent';
  activeConstraints: string[];
}

export interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestampMs: number;
}

export type AgentResponseChunk = 
  | { type: 'text'; data: TextChunk; sequenceNumber: number }
  | { type: 'tool_call'; data: ToolCallChunk; sequenceNumber: number }
  | { type: 'thinking'; data: ThinkingChunk; sequenceNumber: number }
  | { type: 'final'; data: FinalChunk; sequenceNumber: number };

export interface TextChunk {
  content: string;
  sentenceBoundary: boolean;
}

export interface ToolCallChunk {
  toolName: string;
  paramsPartialJson: string;
  complete: boolean;
}

export interface FinalChunk {
  nextAction: NextAction;
  updatedContext: ConversationContext;
  totalTokens: number;
}

export interface NextAction {
  action: 'continue' | 'handoff' | 'escalate_human' | 'end_session';
  targetAgent?: string;
  reason?: string;
}
```

### 3.3 Usage Example

```typescript
// Coordination layer calling agent pool
const agentPool = new AgentPoolClient('grpc://agent-pool:50052');

async function processUserUtterance(sessionId: string, transcript: string) {
  const request: TaskRequest = {
    requestId: uuid(),
    sessionId,
    userId: session.userId,
    taskType: TaskType.TRIAGE,
    userInput: transcript,
    context: await loadContext(sessionId),
    timeoutSeconds: 10,
    metadata: {
      channel: 'voice',
      language: 'en',
    },
    timestampMs: Date.now(),
  };
  
  // Stream response for real-time TTS
  const chunks = agentPool.streamAgentResponse(request);
  
  let fullResponse = '';
  for await (const chunk of chunks) {
    switch (chunk.type) {
      case 'text':
        fullResponse += chunk.data.content;
        
        // Send to TTS at sentence boundaries
        if (chunk.data.sentenceBoundary) {
          await voicePipeline.synthesize(sessionId, fullResponse);
          fullResponse = '';
        }
        break;
      
      case 'tool_call':
        if (chunk.data.complete) {
          // Log tool execution for dashboard
          await dashboard.notifyToolCall(sessionId, chunk.data);
        }
        break;
      
      case 'thinking':
        // Show in supervisor dashboard only
        await dashboard.streamThinking(sessionId, chunk.data.thought);
        break;
      
      case 'final':
        // Handle next action
        if (chunk.data.nextAction.action === 'handoff') {
          await agentPool.handoffAgent({
            requestId: uuid(),
            sessionId,
            fromAgent: 'coordinator',
            toAgent: chunk.data.nextAction.targetAgent!,
            reason: chunk.data.nextAction.reason!,
            context: chunk.data.updatedContext,
          });
        }
        break;
    }
  }
}
```

---

## 4. Agent Pool ↔ Data Layer

**Purpose:** Persist session state, retrieve context, log events, search memory

**Protocol:** PostgreSQL wire protocol (SQL), Redis protocol

### 4.1 TypeScript Data Access Interface

```typescript
/**
 * Data Layer Client for Agent Pool
 */
export interface DataLayerClient {
  // Session management
  sessions: SessionRepository;
  
  // Message history
  messages: MessageRepository;
  
  // Memory/context search
  memory: MemoryRepository;
  
  // Audit logging
  audit: AuditRepository;
  
  // Recordings
  recordings: RecordingRepository;
}

// ===== SESSION REPOSITORY =====

export interface SessionRepository {
  /**
   * Create new voice session
   */
  create(session: CreateSessionRequest): Promise<VoiceSession>;
  
  /**
   * Get session by ID (Redis-cached)
   */
  get(sessionId: string): Promise<VoiceSession | null>;
  
  /**
   * Update session state
   */
  update(sessionId: string, updates: Partial<VoiceSession>): Promise<VoiceSession>;
  
  /**
   * End session
   */
  end(sessionId: string, outcome: SessionOutcome): Promise<VoiceSession>;
  
  /**
   * List active sessions for agent
   */
  listActive(agentId: string): Promise<VoiceSession[]>;
  
  /**
   * Get session metrics
   */
  getMetrics(sessionId: string): Promise<SessionMetrics>;
}

export interface CreateSessionRequest {
  userId: string;
  agentId: string;
  channelType: 'web' | 'mobile' | 'phone' | 'discord' | 'telegram';
  channelMetadata: {
    phoneNumber?: string;
    callSid?: string;
    ipAddress?: string;
    userAgent?: string;
  };
  recordingConsent: boolean;
  tags?: string[];
}

export interface VoiceSession {
  sessionId: string;
  userId: string;
  agentId: string;
  channelType: string;
  channelMetadata: Record<string, any>;
  startedAt: Date;
  endedAt: Date | null;
  durationSeconds: number | null;
  status: 'active' | 'completed' | 'escalated' | 'abandoned' | 'error';
  turnCount: number;
  lastActivityAt: Date;
  currentIntent: string | null;
  coordinationState: {
    handoffHistory: HandoffEntry[];
    activeConstraints: string[];
    escalationFlags: string[];
  };
  metrics: SessionMetrics;
  recordingUrl: string | null;
  recordingConsent: boolean;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface HandoffEntry {
  fromAgent: string;
  toAgent: string;
  timestamp: Date;
  reason: string;
}

export interface SessionMetrics {
  avgLatencyMs: number;
  sttLatencyMs: number;
  ttsLatencyMs: number;
  modelLatencyMs: number;
  interruptionCount: number;
}

export interface SessionOutcome {
  status: 'completed' | 'escalated' | 'abandoned' | 'error';
  reason?: string;
  summary?: string;
}

// ===== MESSAGE REPOSITORY =====

export interface MessageRepository {
  /**
   * Store conversation message
   */
  create(message: CreateMessageRequest): Promise<ConversationMessage>;
  
  /**
   * Get message history for session
   */
  getHistory(sessionId: string, limit?: number): Promise<ConversationMessage[]>;
  
  /**
   * Get last N messages (for context window)
   */
  getRecent(sessionId: string, count: number): Promise<ConversationMessage[]>;
  
  /**
   * Search messages by content
   */
  search(query: MessageSearchQuery): Promise<ConversationMessage[]>;
}

export interface CreateMessageRequest {
  sessionId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  contentTokenized?: boolean;
  audio?: {
    durationMs: number;
    sttProvider: string;
    sttConfidence: number;
    audioUrl?: string;
  };
  tts?: {
    provider: string;
    voiceId: string;
    latencyMs: number;
    audioUrl?: string;
  };
  intent?: string;
  entities?: Record<string, any>;
  sentiment?: 'positive' | 'neutral' | 'negative';
  tokensUsed?: number;
  modelVersion?: string;
}

export interface ConversationMessage {
  messageId: string;
  sessionId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  contentTokenized: boolean;
  audio: {
    durationMs: number | null;
    sttProvider: string | null;
    sttConfidence: number | null;
    audioUrl: string | null;
  };
  tts: {
    provider: string | null;
    voiceId: string | null;
    latencyMs: number | null;
    audioUrl: string | null;
  };
  intent: string | null;
  entities: Record<string, any>;
  sentiment: 'positive' | 'neutral' | 'negative' | null;
  embeddingId: string | null;
  timestamp: Date;
  tokensUsed: number | null;
  modelVersion: string | null;
}

export interface MessageSearchQuery {
  sessionId?: string;
  userId?: string;
  role?: 'user' | 'assistant' | 'system';
  intentFilter?: string[];
  dateFrom?: Date;
  dateTo?: Date;
  textSearch?: string;
  limit?: number;
}

// ===== MEMORY REPOSITORY =====

export interface MemoryRepository {
  /**
   * Store vector embedding for semantic search
   */
  store(embedding: CreateEmbeddingRequest): Promise<MemoryVector>;
  
  /**
   * Semantic search (cosine similarity)
   */
  search(query: MemorySearchQuery): Promise<MemorySearchResult[]>;
  
  /**
   * Get embeddings for session
   */
  getForSession(sessionId: string): Promise<MemoryVector[]>;
  
  /**
   * Delete expired embeddings
   */
  cleanup(olderThan: Date): Promise<number>;
}

export interface CreateEmbeddingRequest {
  sessionId: string;
  messageId?: string;
  embedding: number[];
  embeddingModel: string;
  content: string;
  contentType: 'message' | 'summary' | 'constraint' | 'knowledge';
  metadata: {
    userId: string;
    agentId: string;
    intent?: string;
    tags?: string[];
    timestamp: Date;
  };
  expiresAt?: Date;
}

export interface MemoryVector {
  embeddingId: string;
  sessionId: string;
  messageId: string | null;
  embedding: number[];
  embeddingModel: string;
  content: string;
  contentType: string;
  metadata: Record<string, any>;
  createdAt: Date;
  expiresAt: Date | null;
}

export interface MemorySearchQuery {
  queryEmbedding: number[];
  userId?: string;
  sessionId?: string;
  contentType?: string;
  tags?: string[];
  limit?: number;
  minSimilarity?: number;  // Cosine similarity threshold (0.0-1.0)
}

export interface MemorySearchResult {
  vector: MemoryVector;
  similarity: number;  // Cosine similarity score
}

// ===== AUDIT REPOSITORY =====

export interface AuditRepository {
  /**
   * Log audit event (append-only)
   */
  log(event: CreateAuditEventRequest): Promise<AuditEvent>;
  
  /**
   * Query audit log
   */
  query(query: AuditQuery): Promise<AuditEvent[]>;
  
  /**
   * Get events for session (compliance)
   */
  getForSession(sessionId: string): Promise<AuditEvent[]>;
  
  /**
   * Get events for user (GDPR compliance)
   */
  getForUser(userId: string, dateFrom?: Date, dateTo?: Date): Promise<AuditEvent[]>;
}

export interface CreateAuditEventRequest {
  sessionId?: string;
  userId?: string;
  eventType: 
    | 'session.started'
    | 'session.ended'
    | 'message.sent'
    | 'message.received'
    | 'agent.handoff'
    | 'escalation.triggered'
    | 'recording.started'
    | 'recording.stopped'
    | 'access.granted'
    | 'access.denied'
    | 'data.exported'
    | 'system.error';
  actor: {
    type: 'user' | 'agent' | 'system' | 'admin';
    id: string;
    ipAddress?: string;
  };
  payload: Record<string, any>;
  sensitive?: boolean;
}

export interface AuditEvent {
  eventId: string;
  sessionId: string | null;
  userId: string | null;
  eventType: string;
  actor: {
    type: string;
    id: string;
    ipAddress: string | null;
  };
  payload: Record<string, any>;
  sensitive: boolean;
  signature: string | null;
  timestamp: Date;
  serverTimestamp: Date;
}

export interface AuditQuery {
  eventTypes?: string[];
  sessionId?: string;
  userId?: string;
  actorType?: string;
  dateFrom?: Date;
  dateTo?: Date;
  sensitiveOnly?: boolean;
  limit?: number;
}

// ===== RECORDING REPOSITORY =====

export interface RecordingRepository {
  /**
   * Register new recording
   */
  create(recording: CreateRecordingRequest): Promise<Recording>;
  
  /**
   * Get recording metadata
   */
  get(recordingId: string): Promise<Recording | null>;
  
  /**
   * Generate presigned URL for playback
   */
  getPlaybackUrl(recordingId: string, expiresInSeconds?: number): Promise<string>;
  
  /**
   * Mark recording as transcribed
   */
  markTranscribed(recordingId: string): Promise<void>;
  
  /**
   * List recordings eligible for deletion
   */
  listExpired(): Promise<Recording[]>;
  
  /**
   * Delete recording (compliance)
   */
  delete(recordingId: string): Promise<void>;
}

export interface CreateRecordingRequest {
  sessionId: string;
  storagePath: string;
  storageProvider: string;
  fileSizeBytes: number;
  durationSeconds: number;
  codec: string;
  sampleRate: number;
  channels: number;
  encrypted: boolean;
  encryptionKeyId?: string;
  userConsent: boolean;
  consentTimestamp: Date;
  retentionPolicy: string;
  deleteAfter: Date;
}

export interface Recording {
  recordingId: string;
  sessionId: string;
  storagePath: string;
  storageProvider: string;
  fileSizeBytes: number;
  durationSeconds: number;
  codec: string;
  sampleRate: number;
  channels: number;
  encrypted: boolean;
  encryptionKeyId: string | null;
  userConsent: boolean;
  consentTimestamp: Date;
  retentionPolicy: string;
  deleteAfter: Date;
  transcribed: boolean;
  analyzed: boolean;
  createdAt: Date;
  accessedAt: Date | null;
}
```

### 4.2 Usage Example

```typescript
// Agent using data layer
const data = new DataLayerClient({
  postgres: 'postgresql://user:pass@db:5432/voice_agent',
  redis: 'redis://cache:6379',
});

async function handleNewCall(callMetadata: CallMetadata) {
  // 1. Create session
  const session = await data.sessions.create({
    userId: callMetadata.callerId,
    agentId: 'coordinator',
    channelType: 'phone',
    channelMetadata: {
      phoneNumber: callMetadata.phoneNumber,
      callSid: callMetadata.callSid,
    },
    recordingConsent: callMetadata.recordingConsent,
    tags: ['inbound', 'sales'],
  });
  
  // 2. Log audit event
  await data.audit.log({
    sessionId: session.sessionId,
    userId: session.userId,
    eventType: 'session.started',
    actor: {
      type: 'system',
      id: 'voice-gateway',
    },
    payload: {
      channel: 'phone',
      phoneNumber: callMetadata.phoneNumber,
    },
  });
  
  // 3. Store user message
  const message = await data.messages.create({
    sessionId: session.sessionId,
    role: 'user',
    content: transcript,
    audio: {
      durationMs: audioDuration,
      sttProvider: 'faster-whisper',
      sttConfidence: 0.95,
      audioUrl: 's3://bucket/audio/segment.opus',
    },
    intent: 'booking',
    entities: { date: '2026-03-15', time: '14:00' },
  });
  
  // 4. Search similar past conversations
  const embedding = await embedText(transcript);
  const similar = await data.memory.search({
    queryEmbedding: embedding,
    userId: session.userId,
    contentType: 'message',
    limit: 5,
    minSimilarity: 0.7,
  });
  
  return { session, message, similarContext: similar };
}
```

---

## 5. Supervisor Dashboard ↔ Backend

**Purpose:** Real-time monitoring, intervention commands, dashboard state sync

**Protocol:** WebSocket for events, REST for commands

### 5.1 WebSocket Events (Server → Dashboard)

```typescript
/**
 * Events streamed to supervisor dashboard
 */
export type SupervisorEvent = 
  | CallStartedEvent
  | TranscriptEvent
  | ToolInvokedEvent
  | HandoffEvent
  | EscalationEvent
  | MetricsEvent
  | CallEndedEvent
  | ErrorEvent;

export interface CallStartedEvent {
  type: 'call_started';
  data: {
    sessionId: string;
    userId: string;
    agentId: string;
    channelType: string;
    phoneNumber?: string;
    timestamp: string;
  };
}

export interface TranscriptEvent {
  type: 'transcript';
  data: {
    sessionId: string;
    role: 'user' | 'assistant';
    text: string;
    isFinal: boolean;
    confidence: number;
    timestamp: string;
  };
}

export interface ToolInvokedEvent {
  type: 'tool_invoked';
  data: {
    sessionId: string;
    toolName: string;
    params: Record<string, any>;
    result?: Record<string, any>;
    success: boolean;
    executionTimeMs: number;
    timestamp: string;
  };
}

export interface HandoffEvent {
  type: 'handoff';
  data: {
    sessionId: string;
    fromAgent: string;
    toAgent: string;
    reason: string;
    timestamp: string;
  };
}

export interface EscalationEvent {
  type: 'escalation_requested';
  data: {
    sessionId: string;
    agentId: string;
    reason: string;
    urgency: 'low' | 'medium' | 'high' | 'critical';
    timestamp: string;
  };
}

export interface MetricsEvent {
  type: 'metrics';
  data: {
    sessionId: string;
    metrics: {
      avgLatencyMs: number;
      sttLatencyMs: number;
      ttsLatencyMs: number;
      modelLatencyMs: number;
      interruptionCount: number;
    };
    timestamp: string;
  };
}

export interface CallEndedEvent {
  type: 'call_ended';
  data: {
    sessionId: string;
    outcome: 'completed' | 'escalated' | 'abandoned' | 'error';
    durationSeconds: number;
    turnCount: number;
    summary?: string;
    timestamp: string;
  };
}

export interface ErrorEvent {
  type: 'error';
  data: {
    sessionId?: string;
    component: string;
    errorCode: string;
    message: string;
    severity: 'warning' | 'error' | 'critical';
    timestamp: string;
  };
}
```

### 5.2 WebSocket Client Interface (Dashboard)

```typescript
/**
 * WebSocket client for supervisor dashboard
 */
export interface SupervisorWebSocketClient {
  /**
   * Connect to event stream
   */
  connect(url: string, authToken: string): Promise<void>;
  
  /**
   * Subscribe to specific sessions
   */
  subscribe(sessionIds: string[]): void;
  
  /**
   * Subscribe to all sessions for an agent
   */
  subscribeAgent(agentId: string): void;
  
  /**
   * Unsubscribe from sessions
   */
  unsubscribe(sessionIds: string[]): void;
  
  /**
   * Listen for events
   */
  on(eventType: string, handler: (event: SupervisorEvent) => void): void;
  
  /**
   * Disconnect
   */
  disconnect(): void;
}

// Usage
const ws = new SupervisorWebSocketClient();
await ws.connect('wss://backend.example.com/supervisor/events', authToken);

ws.subscribe(['session-123', 'session-456']);

ws.on('transcript', (event) => {
  console.log(`[${event.data.role}]: ${event.data.text}`);
});

ws.on('escalation_requested', (event) => {
  showAlert(`Session ${event.data.sessionId} needs help: ${event.data.reason}`);
});
```

### 5.3 REST API (Dashboard → Backend)

```typescript
/**
 * REST API client for supervisor commands
 */
export interface SupervisorAPIClient {
  /**
   * Get active sessions
   */
  getActiveSessions(filters?: SessionFilters): Promise<VoiceSession[]>;
  
  /**
   * Get session details
   */
  getSession(sessionId: string): Promise<SessionDetails>;
  
  /**
   * Get session transcript
   */
  getTranscript(sessionId: string): Promise<ConversationMessage[]>;
  
  /**
   * Whisper message to agent (caller doesn't hear)
   */
  whisper(sessionId: string, message: string): Promise<void>;
  
  /**
   * Take over call (human supervisor speaks)
   */
  takeover(sessionId: string): Promise<TakeoverSession>;
  
  /**
   * Inject context into agent
   */
  injectContext(sessionId: string, context: string): Promise<void>;
  
  /**
   * Terminate call
   */
  terminate(sessionId: string, reason: string): Promise<void>;
  
  /**
   * Get agent status
   */
  getAgentStatus(agentId?: string): Promise<AgentStatus[]>;
  
  /**
   * Get platform metrics
   */
  getMetrics(timeRange: TimeRange): Promise<PlatformMetrics>;
}

export interface SessionFilters {
  agentId?: string;
  status?: ('active' | 'completed' | 'escalated')[];
  channelType?: string;
  tags?: string[];
  dateFrom?: Date;
  dateTo?: Date;
}

export interface SessionDetails {
  session: VoiceSession;
  messages: ConversationMessage[];
  metrics: SessionMetrics;
  recordingUrl?: string;
  activeAgent: AgentStatus;
}

export interface TakeoverSession {
  sessionId: string;
  audioStreamUrl: string;  // WebRTC SDP or endpoint
  controlToken: string;
}

export interface TimeRange {
  from: Date;
  to: Date;
}

export interface PlatformMetrics {
  activeSessions: number;
  totalCallsToday: number;
  avgCallDuration: number;
  avgLatency: number;
  successRate: number;
  escalationRate: number;
  agentUtilization: Record<string, number>;
  errorRate: number;
}
```

### 5.4 REST Endpoint Definitions

```typescript
// OpenAPI-style definitions

/**
 * GET /api/v1/supervisor/sessions
 * Get active sessions with optional filters
 */
interface GetSessionsRequest {
  agentId?: string;
  status?: string[];
  channelType?: string;
  tags?: string[];
  limit?: number;
}

interface GetSessionsResponse {
  sessions: VoiceSession[];
  total: number;
}

/**
 * POST /api/v1/supervisor/sessions/{sessionId}/whisper
 * Send whisper message to agent
 */
interface WhisperRequest {
  message: string;
}

interface WhisperResponse {
  success: boolean;
  deliveredAt: string;
}

/**
 * POST /api/v1/supervisor/sessions/{sessionId}/takeover
 * Take over call
 */
interface TakeoverRequest {
  supervisorId: string;
}

interface TakeoverResponse {
  success: boolean;
  audioStreamUrl: string;
  controlToken: string;
}

/**
 * POST /api/v1/supervisor/sessions/{sessionId}/inject-context
 * Inject context into agent
 */
interface InjectContextRequest {
  context: string;
  priority?: 'low' | 'normal' | 'high';
}

interface InjectContextResponse {
  success: boolean;
  acknowledged: boolean;
}

/**
 * POST /api/v1/supervisor/sessions/{sessionId}/terminate
 * Terminate call
 */
interface TerminateRequest {
  reason: string;
  playMessage?: string;  // Message to play before hanging up
}

interface TerminateResponse {
  success: boolean;
  terminatedAt: string;
}

/**
 * GET /api/v1/supervisor/metrics
 * Get platform metrics
 */
interface GetMetricsRequest {
  from: string;  // ISO 8601
  to: string;
  granularity?: 'minute' | 'hour' | 'day';
}

interface GetMetricsResponse {
  metrics: PlatformMetrics;
  timeSeries?: MetricsTimeSeries[];
}

interface MetricsTimeSeries {
  timestamp: string;
  activeSessions: number;
  avgLatency: number;
  errorRate: number;
}
```

### 5.5 Usage Example

```typescript
// Supervisor dashboard implementation
const api = new SupervisorAPIClient('https://backend.example.com');
const ws = new SupervisorWebSocketClient();

// Connect to live events
await ws.connect('wss://backend.example.com/supervisor/events', authToken);
ws.subscribeAgent('coordinator');

// Display live transcripts
ws.on('transcript', (event) => {
  if (event.data.isFinal) {
    addToTranscriptUI(event.data.sessionId, event.data.role, event.data.text);
  }
});

// Handle escalations
ws.on('escalation_requested', async (event) => {
  const session = await api.getSession(event.data.sessionId);
  
  showEscalationModal({
    session,
    reason: event.data.reason,
    actions: [
      {
        label: 'Whisper to Agent',
        handler: async () => {
          const advice = await promptSupervisor('What should the agent do?');
          await api.whisper(session.sessionId, advice);
        },
      },
      {
        label: 'Take Over Call',
        handler: async () => {
          const takeover = await api.takeover(session.sessionId);
          await startWebRTCSession(takeover.audioStreamUrl, takeover.controlToken);
        },
      },
      {
        label: 'Terminate',
        handler: async () => {
          await api.terminate(session.sessionId, 'Supervisor decision');
        },
      },
    ],
  });
});

// Show metrics dashboard
const metrics = await api.getMetrics({
  from: new Date(Date.now() - 3600000),  // Last hour
  to: new Date(),
  granularity: 'minute',
});

renderMetricsDashboard(metrics);
```

---

## 6. Telephony ↔ Voice Pipeline

**Purpose:** Call control, audio streaming, call events

**Protocol:** WebSocket for audio, REST for call control

### 6.1 Call Control REST API

```typescript
/**
 * Telephony API for call control
 */
export interface TelephonyAPI {
  /**
   * Initiate outbound call
   */
  makeCall(request: MakeCallRequest): Promise<CallSession>;
  
  /**
   * Answer incoming call
   */
  answerCall(callId: string): Promise<CallSession>;
  
  /**
   * Hangup call
   */
  hangup(callId: string, reason?: string): Promise<void>;
  
  /**
   * Transfer call
   */
  transfer(callId: string, destination: string): Promise<void>;
  
  /**
   * Put call on hold
   */
  hold(callId: string, playMusic?: boolean): Promise<void>;
  
  /**
   * Resume call from hold
   */
  resume(callId: string): Promise<void>;
  
  /**
   * Send DTMF tones
   */
  sendDTMF(callId: string, digits: string): Promise<void>;
  
  /**
   * Get call status
   */
  getStatus(callId: string): Promise<CallStatus>;
}

export interface MakeCallRequest {
  from: string;               // E.164 format: "+14155551234"
  to: string;                 // E.164 format
  callbackUrl: string;        // Webhook for call events
  audioWebSocketUrl: string;  // Where to stream audio
  metadata?: Record<string, string>;
  recordingEnabled?: boolean;
  maxDuration?: number;       // Seconds
}

export interface CallSession {
  callId: string;
  callSid: string;            // Provider call ID (Twilio/Jambonz)
  from: string;
  to: string;
  direction: 'inbound' | 'outbound';
  status: CallStatus;
  audioStreamUrl: string;     // WebSocket URL for audio
  createdAt: string;
}

export enum CallStatus {
  INITIATING = 'initiating',
  RINGING = 'ringing',
  IN_PROGRESS = 'in_progress',
  ON_HOLD = 'on_hold',
  COMPLETED = 'completed',
  FAILED = 'failed',
  BUSY = 'busy',
  NO_ANSWER = 'no_answer',
}
```

### 6.2 Call Event Webhooks

```typescript
/**
 * Webhooks sent by telephony provider to voice pipeline
 */
export type CallEvent = 
  | CallInitiatedEvent
  | CallRingingEvent
  | CallAnsweredEvent
  | DTMFReceivedEvent
  | CallEndedEvent
  | CallFailedEvent;

export interface CallInitiatedEvent {
  type: 'call.initiated';
  data: {
    callId: string;
    callSid: string;
    from: string;
    to: string;
    direction: 'inbound' | 'outbound';
    timestamp: string;
  };
}

export interface CallRingingEvent {
  type: 'call.ringing';
  data: {
    callId: string;
    timestamp: string;
  };
}

export interface CallAnsweredEvent {
  type: 'call.answered';
  data: {
    callId: string;
    answeredAt: string;
    audioStreamUrl: string;  // WebSocket URL
  };
}

export interface DTMFReceivedEvent {
  type: 'dtmf.received';
  data: {
    callId: string;
    digit: string;           // "0"-"9", "*", "#"
    timestamp: string;
  };
}

export interface CallEndedEvent {
  type: 'call.ended';
  data: {
    callId: string;
    reason: 'completed' | 'busy' | 'failed' | 'no_answer' | 'canceled';
    duration: number;        // Seconds
    endedAt: string;
  };
}

export interface CallFailedEvent {
  type: 'call.failed';
  data: {
    callId: string;
    errorCode: string;
    errorMessage: string;
    timestamp: string;
  };
}

// Webhook handler
app.post('/webhooks/telephony/events', async (req, res) => {
  const event: CallEvent = req.body;
  
  switch (event.type) {
    case 'call.answered':
      // Connect audio stream to voice pipeline
      await voicePipeline.connectAudio(
        event.data.callId,
        event.data.audioStreamUrl
      );
      break;
    
    case 'call.ended':
      // Clean up resources
      await voicePipeline.disconnect(event.data.callId);
      break;
    
    case 'dtmf.received':
      // Handle IVR input
      await handleDTMF(event.data.callId, event.data.digit);
      break;
  }
  
  res.sendStatus(200);
});
```

### 6.3 Audio Streaming (WebSocket)

```typescript
/**
 * WebSocket protocol for bidirectional audio streaming
 */
export interface AudioWebSocketProtocol {
  /**
   * Connect to audio stream
   */
  connect(callId: string, url: string): Promise<AudioStream>;
  
  /**
   * Send audio to caller
   */
  sendAudio(stream: AudioStream, audioData: Buffer): Promise<void>;
  
  /**
   * Receive audio from caller
   */
  onAudioReceived(stream: AudioStream, handler: (audioData: Buffer) => void): void;
  
  /**
   * Disconnect audio stream
   */
  disconnect(stream: AudioStream): Promise<void>;
}

export interface AudioStream {
  callId: string;
  websocket: WebSocket;
  config: AudioStreamConfig;
}

export interface AudioStreamConfig {
  codec: 'opus' | 'pcm' | 'mulaw';
  sampleRate: 8000 | 16000 | 24000 | 48000;
  channels: 1 | 2;
  bitrate?: number;  // For Opus
}

// WebSocket message types
export type AudioMessage = 
  | { type: 'config'; config: AudioStreamConfig }
  | { type: 'audio'; data: string; timestamp: number }  // base64-encoded
  | { type: 'silence'; durationMs: number }
  | { type: 'error'; code: string; message: string };

// Example implementation
class TelephonyAudioStream implements AudioWebSocketProtocol {
  async connect(callId: string, url: string): Promise<AudioStream> {
    const ws = new WebSocket(url);
    
    await new Promise((resolve) => {
      ws.on('open', () => {
        // Send config
        ws.send(JSON.stringify({
          type: 'config',
          config: {
            codec: 'opus',
            sampleRate: 16000,
            channels: 1,
            bitrate: 16,
          },
        }));
        resolve(null);
      });
    });
    
    return { callId, websocket: ws, config: { ... } };
  }
  
  async sendAudio(stream: AudioStream, audioData: Buffer): Promise<void> {
    const message: AudioMessage = {
      type: 'audio',
      data: audioData.toString('base64'),
      timestamp: Date.now(),
    };
    stream.websocket.send(JSON.stringify(message));
  }
  
  onAudioReceived(stream: AudioStream, handler: (audioData: Buffer) => void): void {
    stream.websocket.on('message', (data) => {
      const message: AudioMessage = JSON.parse(data.toString());
      if (message.type === 'audio') {
        const audioBuffer = Buffer.from(message.data, 'base64');
        handler(audioBuffer);
      }
    });
  }
  
  async disconnect(stream: AudioStream): Promise<void> {
    stream.websocket.close();
  }
}
```

### 6.4 Usage Example

```typescript
// Voice pipeline receiving call
const telephony = new TelephonyAPI('https://jambonz.example.com');
const audioStream = new TelephonyAudioStream();

// Handle incoming call webhook
app.post('/webhooks/telephony/incoming', async (req, res) => {
  const event: CallInitiatedEvent = req.body;
  
  // Answer call
  const call = await telephony.answerCall(event.data.callId);
  
  // Connect audio stream
  const stream = await audioStream.connect(
    call.callId,
    call.audioStreamUrl
  );
  
  // Send audio to voice pipeline
  audioStream.onAudioReceived(stream, async (audioData) => {
    await voicePipeline.processAudio(call.callId, audioData);
  });
  
  // Receive TTS audio and send to caller
  voicePipeline.onTTSAudio(call.callId, async (ttsAudio) => {
    await audioStream.sendAudio(stream, ttsAudio);
  });
  
  res.sendStatus(200);
});

// Make outbound call
async function makeOutboundCall(phoneNumber: string) {
  const call = await telephony.makeCall({
    from: '+14155551234',
    to: phoneNumber,
    callbackUrl: 'https://our-gateway.com/webhooks/telephony/events',
    audioWebSocketUrl: 'wss://our-gateway.com/audio-stream',
    recordingEnabled: true,
  });
  
  return call;
}
```

---

## 7. Common Types

### 7.1 Universally Shared Types

```typescript
/**
 * Request tracing ID (UUIDv7)
 */
export type RequestId = string;

/**
 * Session identifier (UUIDv7)
 */
export type SessionId = string;

/**
 * User identifier
 */
export type UserId = string;

/**
 * Agent identifier
 */
export type AgentId = string;

/**
 * ISO 8601 timestamp
 */
export type Timestamp = string;

/**
 * E.164 phone number format
 */
export type PhoneNumber = string;

/**
 * Latency in milliseconds
 */
export type LatencyMs = number;

/**
 * Confidence score (0.0 - 1.0)
 */
export type Confidence = number;
```

### 7.2 Observability Metadata

```typescript
/**
 * Metadata included in all requests for observability
 */
export interface ObservabilityMetadata {
  requestId: RequestId;
  sessionId?: SessionId;
  userId?: UserId;
  traceId?: string;           // Distributed tracing (OpenTelemetry)
  spanId?: string;
  timestamp: Timestamp;
  version: string;            // API version
}

/**
 * Performance metrics attached to responses
 */
export interface PerformanceMetrics {
  processingTimeMs: LatencyMs;
  queueTimeMs?: LatencyMs;
  databaseTimeMs?: LatencyMs;
  externalApiTimeMs?: LatencyMs;
}
```

---

## 8. Error Handling

### 8.1 Standardized Error Format

```typescript
/**
 * Standard error response across all APIs
 */
export interface APIError {
  error: {
    code: string;             // Machine-readable error code
    message: string;          // Human-readable message
    details?: Record<string, any>;
    requestId: RequestId;
    timestamp: Timestamp;
    retryable: boolean;       // Can client retry?
    documentation?: string;   // Link to error docs
  };
}

/**
 * Error codes by category
 */
export enum ErrorCode {
  // Client errors (4xx)
  INVALID_REQUEST = 'invalid_request',
  UNAUTHORIZED = 'unauthorized',
  FORBIDDEN = 'forbidden',
  NOT_FOUND = 'not_found',
  CONFLICT = 'conflict',
  RATE_LIMITED = 'rate_limited',
  
  // Server errors (5xx)
  INTERNAL_ERROR = 'internal_error',
  SERVICE_UNAVAILABLE = 'service_unavailable',
  TIMEOUT = 'timeout',
  
  // Voice pipeline specific
  STT_FAILED = 'stt_failed',
  TTS_FAILED = 'tts_failed',
  AUDIO_CODEC_UNSUPPORTED = 'audio_codec_unsupported',
  
  // Agent pool specific
  AGENT_UNAVAILABLE = 'agent_unavailable',
  CONTEXT_TOO_LARGE = 'context_too_large',
  TOOL_EXECUTION_FAILED = 'tool_execution_failed',
  
  // Data layer specific
  DATABASE_ERROR = 'database_error',
  CACHE_ERROR = 'cache_error',
  
  // Telephony specific
  CALL_FAILED = 'call_failed',
  INVALID_PHONE_NUMBER = 'invalid_phone_number',
  NO_ANSWER = 'no_answer',
}

/**
 * Error with retry strategy
 */
export interface RetryableError extends APIError {
  error: APIError['error'] & {
    retryAfterSeconds?: number;
    maxRetries?: number;
  };
}
```

### 8.2 Error Handling Examples

```typescript
// Client-side error handling
try {
  const response = await agentPool.dispatchTask(request);
} catch (error) {
  if (error instanceof APIError) {
    switch (error.error.code) {
      case ErrorCode.AGENT_UNAVAILABLE:
        // Queue request for retry
        await retryQueue.push(request, { delay: 5000 });
        break;
      
      case ErrorCode.RATE_LIMITED:
        // Back off exponentially
        await sleep(error.error.retryAfterSeconds * 1000);
        return retry(request);
      
      case ErrorCode.CONTEXT_TOO_LARGE:
        // Truncate context and retry
        request.context = truncateContext(request.context);
        return retry(request);
      
      default:
        // Log and alert
        logger.error('Unhandled error', error);
        alerting.notify(error);
    }
  }
}

// Server-side error creation
function createError(
  code: ErrorCode,
  message: string,
  details?: Record<string, any>
): APIError {
  return {
    error: {
      code,
      message,
      details,
      requestId: getCurrentRequestId(),
      timestamp: new Date().toISOString(),
      retryable: RETRYABLE_CODES.includes(code),
      documentation: `https://docs.example.com/errors/${code}`,
    },
  };
}

// Usage
if (!session) {
  throw createError(
    ErrorCode.NOT_FOUND,
    `Session ${sessionId} not found`,
    { sessionId }
  );
}
```

---

## 9. Versioning & Compatibility

### 9.1 API Versioning Strategy

```typescript
/**
 * Version negotiation for forward/backward compatibility
 */
export interface VersionedRequest {
  version: string;            // "1.0", "1.1", "2.0"
  minVersion?: string;        // Minimum server version required
}

export interface VersionedResponse {
  version: string;            // Server version
  deprecated?: boolean;       // Is this version deprecated?
  sunsetDate?: string;        // When this version will be removed
}

// Version compatibility matrix
export const VERSION_COMPATIBILITY = {
  '1.0': { supportedUntil: '2027-01-01' },
  '1.1': { supportedUntil: '2027-06-01' },
  '2.0': { supportedUntil: '2028-01-01' },
};
```

### 9.2 Feature Flags

```typescript
/**
 * Feature flags for gradual rollout
 */
export interface FeatureFlags {
  streamingResponses: boolean;
  semanticSearch: boolean;
  multiModalInput: boolean;
  advancedMetrics: boolean;
}

// Check feature availability
function isFeatureEnabled(flag: keyof FeatureFlags, userId: string): boolean {
  const flags = getFeatureFlags(userId);
  return flags[flag] ?? false;
}

// Use in API
if (isFeatureEnabled('streamingResponses', request.userId)) {
  return streamAgentResponse(request);
} else {
  return dispatchTask(request);
}
```

### 9.3 Breaking Change Protocol

```markdown
# Breaking Change Checklist

1. **Announce:** 90 days before breaking change
2. **Deprecation:** Add `deprecated: true` to response
3. **Migration guide:** Publish docs with examples
4. **Dual support:** Run old + new versions in parallel for 60 days
5. **Sunset:** Remove old version after sunset date
6. **Monitor:** Track usage of deprecated APIs, contact heavy users
```

---

## Appendix: Quick Reference

### Interface Summary Table

| Boundary | Request Type | Response Type | Protocol | Streaming |
|----------|--------------|---------------|----------|-----------|
| **Telephony ↔ Voice Pipeline** | `AudioFrame` | `ConversationEvent` | WebSocket + REST | ✅ Yes |
| **Voice Pipeline ↔ Coordination** | `AudioFrame` | `ConversationEvent` | gRPC bidirectional | ✅ Yes |
| **Coordination ↔ Agent Pool** | `TaskRequest` | `TaskResponse` / `AgentResponseChunk` | gRPC | ✅ Yes |
| **Agent Pool ↔ Data Layer** | `Create*Request` | Entity objects | PostgreSQL + Redis | ❌ No |
| **Supervisor ↔ Backend** | `SupervisorEvent` / Commands | `APIResponse` | WebSocket + REST | ✅ Events only |

### Key Design Decisions

1. **gRPC for internal services** — Strong typing, streaming, low latency
2. **WebSocket for real-time updates** — Dashboard events, audio streaming
3. **REST for commands** — Supervisor actions, telephony control
4. **PostgreSQL + Redis** — PostgreSQL for durability, Redis for speed
5. **Request IDs everywhere** — Full request tracing across all boundaries

### Performance Targets

| Metric | Target | Measurement |
|--------|--------|-------------|
| Voice Pipeline latency | <200ms | STT + LLM + TTS combined |
| Session lookup | <50ms | Redis cache hit |
| Agent dispatch | <100ms | gRPC call to agent pool |
| Database write | <50ms | PostgreSQL insert (p95) |
| WebSocket event delivery | <10ms | Dashboard event latency |

---

**END OF INTERFACE CONTRACTS**

**Version:** 1.0  
**Last Updated:** 2026-02-27  
**Related Documents:**
- ADR-001: Voice Pipeline Architecture
- ADR-002: Telephony Infrastructure
- ADR-003: Agent Architecture
- data-architecture.md

**Contact:** jarvis@openclaw.ai (Architecture questions)
