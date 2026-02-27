# Voice Agent Coordination System - Data Architecture

**Version:** 1.0  
**Last Updated:** 2026-02-27  
**Status:** Production-Ready Specification

---

## Executive Summary

This document defines the data architecture for a real-time voice agent coordination system capable of handling 100+ concurrent calls with sub-200ms session lookup latency. The architecture employs a **three-tier storage strategy**: Redis for hot session state, PostgreSQL with pgvector for persistent data and semantic search, and append-only audit logs for compliance. All voice recordings and PII are encrypted at rest with tokenization for sensitive fields. Horizontal partitioning on `session_id` and time-based partitioning on audit tables enable linear scalability.

The system prioritizes **immutability** (audit trail), **performance** (Redis caching layer), and **searchability** (vector embeddings for conversation memory). All data models are typed in TypeScript for gateway/API consistency, with PostgreSQL schemas enforcing constraints at the database layer.

---

## 2. Data Models (TypeScript)

### 2.1 VoiceSession

```typescript
interface VoiceSession {
  // Identity
  sessionId: string;              // UUID v7 (time-sortable)
  userId: string;                 // User identifier (may be tokenized for privacy)
  agentId: string;                // Assigned agent or "coordinator"
  
  // Channel metadata
  channelType: 'web' | 'mobile' | 'phone' | 'discord' | 'telegram';
  channelMetadata: {
    phoneNumber?: string;         // E.164 format for telephony
    callSid?: string;             // Twilio/Telnyx call identifier
    ipAddress?: string;           // Client IP (tokenized)
    userAgent?: string;
  };
  
  // Lifecycle
  startedAt: Date;
  endedAt: Date | null;
  durationSeconds: number | null;
  status: 'active' | 'completed' | 'escalated' | 'abandoned' | 'error';
  
  // Conversation state
  turnCount: number;              // Number of user turns
  lastActivityAt: Date;
  currentIntent: string | null;   // e.g., "booking", "information", "escalation"
  
  // Coordination
  coordinationState: {
    handoffHistory: Array<{
      fromAgent: string;
      toAgent: string;
      timestamp: Date;
      reason: string;
    }>;
    activeConstraints: string[];  // Constraint IDs from business rules
    escalationFlags: string[];
  };
  
  // Performance metrics
  metrics: {
    avgLatencyMs: number;
    sttLatencyMs: number;
    ttsLatencyMs: number;
    modelLatencyMs: number;
    interruptionCount: number;
  };
  
  // Recording reference
  recordingUrl: string | null;    // S3/GCS path or null if not recorded
  recordingConsent: boolean;
  
  // Metadata
  tags: string[];                 // ["support", "billing", "vip", etc.]
  createdAt: Date;
  updatedAt: Date;
}
```

### 2.2 ConversationMessage

```typescript
interface ConversationMessage {
  // Identity
  messageId: string;              // UUID v7
  sessionId: string;              // FK to sessions
  
  // Content
  role: 'user' | 'assistant' | 'system';
  content: string;                // Transcript or agent response
  contentTokenized: boolean;      // True if PII has been tokenized
  
  // Audio metadata (for user messages)
  audio: {
    durationMs: number | null;
    sttProvider: 'deepgram' | 'openai' | 'groq' | null;
    sttConfidence: number | null; // 0.0-1.0
    audioUrl: string | null;      // Original audio segment URL
  };
  
  // TTS metadata (for assistant messages)
  tts: {
    provider: 'elevenlabs' | 'openai' | null;
    voiceId: string | null;
    latencyMs: number | null;
    audioUrl: string | null;      // Generated TTS audio URL
  };
  
  // Context
  intent: string | null;          // Detected intent for this turn
  entities: Record<string, any>;  // Extracted entities (dates, names, etc.)
  sentiment: 'positive' | 'neutral' | 'negative' | null;
  
  // Vector embedding (for semantic search)
  embeddingId: string | null;     // FK to memory_vectors
  
  // Metadata
  timestamp: Date;
  tokensUsed: number | null;      // LLM token count
  modelVersion: string | null;    // "gpt-4o-mini", "claude-sonnet-4-5", etc.
}
```

### 2.3 MemoryVector

```typescript
interface MemoryVector {
  // Identity
  embeddingId: string;            // UUID v7
  sessionId: string;              // FK to sessions
  messageId: string | null;       // FK to messages (null for session summaries)
  
  // Vector data
  embedding: number[];            // 1536-dim for OpenAI, 768-dim for others
  embeddingModel: string;         // "text-embedding-3-small", "nomic-embed-text", etc.
  
  // Source content
  content: string;                // Original text that was embedded
  contentType: 'message' | 'summary' | 'constraint' | 'knowledge';
  
  // Metadata for filtering
  metadata: {
    userId: string;
    agentId: string;
    intent: string | null;
    tags: string[];
    timestamp: Date;
  };
  
  // Lifecycle
  createdAt: Date;
  expiresAt: Date | null;         // TTL for ephemeral session context
}
```

### 2.4 AuditEvent

```typescript
interface AuditEvent {
  // Identity
  eventId: string;                // UUID v7 (time-sortable for partitioning)
  sessionId: string | null;       // Null for system-level events
  userId: string | null;
  
  // Event classification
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
  
  // Actor (who triggered this)
  actor: {
    type: 'user' | 'agent' | 'system' | 'admin';
    id: string;
    ipAddress: string | null;     // Tokenized
  };
  
  // Event payload
  payload: Record<string, any>;   // Event-specific data (JSON)
  
  // Security
  sensitive: boolean;             // Flags PII-containing events
  signature: string | null;       // HMAC signature for tamper detection
  
  // Metadata
  timestamp: Date;                // Immutable event time
  serverTimestamp: Date;          // Server receipt time (for clock skew)
}
```

---

## 3. SQL Schema (PostgreSQL)

### 3.1 sessions

```sql
CREATE TABLE sessions (
  -- Identity
  session_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id VARCHAR(255) NOT NULL,
  agent_id VARCHAR(255) NOT NULL,
  
  -- Channel
  channel_type VARCHAR(50) NOT NULL CHECK (channel_type IN ('web', 'mobile', 'phone', 'discord', 'telegram')),
  channel_metadata JSONB NOT NULL DEFAULT '{}',
  
  -- Lifecycle
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ended_at TIMESTAMPTZ,
  duration_seconds INTEGER,
  status VARCHAR(50) NOT NULL DEFAULT 'active' 
    CHECK (status IN ('active', 'completed', 'escalated', 'abandoned', 'error')),
  
  -- Conversation state
  turn_count INTEGER NOT NULL DEFAULT 0,
  last_activity_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  current_intent VARCHAR(255),
  
  -- Coordination
  coordination_state JSONB NOT NULL DEFAULT '{"handoffHistory": [], "activeConstraints": [], "escalationFlags": []}',
  
  -- Metrics
  metrics JSONB NOT NULL DEFAULT '{}',
  
  -- Recording
  recording_url TEXT,
  recording_consent BOOLEAN NOT NULL DEFAULT false,
  
  -- Metadata
  tags TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_sessions_user_id ON sessions(user_id);
CREATE INDEX idx_sessions_agent_id ON sessions(agent_id);
CREATE INDEX idx_sessions_status ON sessions(status) WHERE status = 'active';
CREATE INDEX idx_sessions_started_at ON sessions(started_at DESC);
CREATE INDEX idx_sessions_last_activity ON sessions(last_activity_at DESC) WHERE status = 'active';
CREATE INDEX idx_sessions_tags ON sessions USING GIN(tags);

-- Partitioning strategy (by month for archival)
-- Production: Implement range partitioning on started_at
-- Example: sessions_2026_02, sessions_2026_03, etc.
```

### 3.2 messages

```sql
CREATE TABLE messages (
  -- Identity
  message_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES sessions(session_id) ON DELETE CASCADE,
  
  -- Content
  role VARCHAR(50) NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content TEXT NOT NULL,
  content_tokenized BOOLEAN NOT NULL DEFAULT false,
  
  -- Audio metadata
  audio JSONB NOT NULL DEFAULT '{}',
  
  -- TTS metadata
  tts JSONB NOT NULL DEFAULT '{}',
  
  -- Context
  intent VARCHAR(255),
  entities JSONB NOT NULL DEFAULT '{}',
  sentiment VARCHAR(50) CHECK (sentiment IN ('positive', 'neutral', 'negative')),
  
  -- Vector reference
  embedding_id UUID REFERENCES memory_vectors(embedding_id) ON DELETE SET NULL,
  
  -- Metadata
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  tokens_used INTEGER,
  model_version VARCHAR(100)
);

-- Indexes
CREATE INDEX idx_messages_session_id ON messages(session_id, timestamp DESC);
CREATE INDEX idx_messages_role ON messages(role);
CREATE INDEX idx_messages_intent ON messages(intent) WHERE intent IS NOT NULL;
CREATE INDEX idx_messages_timestamp ON messages(timestamp DESC);

-- Partitioning: Hash partition on session_id for distributed load
-- Production: 16-32 partitions based on session_id hash
```

### 3.3 memory_vectors (pgvector)

```sql
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE memory_vectors (
  -- Identity
  embedding_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES sessions(session_id) ON DELETE CASCADE,
  message_id UUID REFERENCES messages(message_id) ON DELETE SET NULL,
  
  -- Vector data (1536 dimensions for OpenAI text-embedding-3-small)
  embedding vector(1536) NOT NULL,
  embedding_model VARCHAR(100) NOT NULL,
  
  -- Source content
  content TEXT NOT NULL,
  content_type VARCHAR(50) NOT NULL CHECK (content_type IN ('message', 'summary', 'constraint', 'knowledge')),
  
  -- Metadata
  metadata JSONB NOT NULL DEFAULT '{}',
  
  -- Lifecycle
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ
);

-- Indexes for vector similarity search (HNSW for speed)
CREATE INDEX idx_memory_vectors_embedding ON memory_vectors 
  USING hnsw (embedding vector_cosine_ops)
  WITH (m = 16, ef_construction = 64);

-- Standard B-tree indexes
CREATE INDEX idx_memory_vectors_session_id ON memory_vectors(session_id);
CREATE INDEX idx_memory_vectors_content_type ON memory_vectors(content_type);
CREATE INDEX idx_memory_vectors_expires_at ON memory_vectors(expires_at) WHERE expires_at IS NOT NULL;

-- Auto-cleanup expired vectors
CREATE INDEX idx_memory_vectors_cleanup ON memory_vectors(created_at) 
  WHERE expires_at IS NOT NULL AND expires_at < NOW();
```

### 3.4 audit_logs

```sql
CREATE TABLE audit_logs (
  -- Identity
  event_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES sessions(session_id) ON DELETE SET NULL,
  user_id VARCHAR(255),
  
  -- Event classification
  event_type VARCHAR(100) NOT NULL,
  
  -- Actor
  actor JSONB NOT NULL,
  
  -- Payload
  payload JSONB NOT NULL DEFAULT '{}',
  
  -- Security
  sensitive BOOLEAN NOT NULL DEFAULT false,
  signature VARCHAR(512),
  
  -- Timestamps (immutable)
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  server_timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Partitioning: Range partition by timestamp (daily or weekly)
-- Example: audit_logs_2026_02_27, audit_logs_2026_02_28, etc.
-- Append-only table, NO UPDATES OR DELETES

-- Indexes
CREATE INDEX idx_audit_logs_session_id ON audit_logs(session_id) WHERE session_id IS NOT NULL;
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id) WHERE user_id IS NOT NULL;
CREATE INDEX idx_audit_logs_event_type ON audit_logs(event_type);
CREATE INDEX idx_audit_logs_timestamp ON audit_logs(timestamp DESC);
CREATE INDEX idx_audit_logs_sensitive ON audit_logs(sensitive) WHERE sensitive = true;

-- Prevent modifications (append-only enforcement)
CREATE RULE audit_logs_no_update AS ON UPDATE TO audit_logs DO INSTEAD NOTHING;
CREATE RULE audit_logs_no_delete AS ON DELETE TO audit_logs DO INSTEAD NOTHING;
```

### 3.5 recordings

```sql
CREATE TABLE recordings (
  -- Identity
  recording_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES sessions(session_id) ON DELETE RESTRICT,
  
  -- Storage
  storage_path TEXT NOT NULL,     -- S3/GCS: s3://bucket/recordings/YYYY/MM/DD/session_id.opus
  storage_provider VARCHAR(50) NOT NULL,
  file_size_bytes BIGINT NOT NULL,
  duration_seconds INTEGER NOT NULL,
  
  -- Format
  codec VARCHAR(50) NOT NULL,     -- "opus", "mp3", "wav"
  sample_rate INTEGER NOT NULL,   -- 16000, 24000, 44100
  channels INTEGER NOT NULL DEFAULT 1,
  
  -- Security
  encrypted BOOLEAN NOT NULL DEFAULT true,
  encryption_key_id VARCHAR(255), -- KMS key ID or null if using storage-level encryption
  
  -- Consent & compliance
  user_consent BOOLEAN NOT NULL,
  consent_timestamp TIMESTAMPTZ NOT NULL,
  retention_policy VARCHAR(100) NOT NULL, -- "30_days", "90_days", "7_years", etc.
  delete_after TIMESTAMPTZ NOT NULL,
  
  -- Processing status
  transcribed BOOLEAN NOT NULL DEFAULT false,
  analyzed BOOLEAN NOT NULL DEFAULT false,
  
  -- Metadata
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  accessed_at TIMESTAMPTZ
);

-- Indexes
CREATE INDEX idx_recordings_session_id ON recordings(session_id);
CREATE INDEX idx_recordings_delete_after ON recordings(delete_after) WHERE delete_after < NOW() + INTERVAL '7 days';
CREATE INDEX idx_recordings_created_at ON recordings(created_at DESC);

-- Partitioning: Range partition by created_at (monthly)
```

---

## 4. Storage Architecture

### 4.1 Three-Tier Storage Strategy

```
┌─────────────────────────────────────────────────────────────────┐
│                        APPLICATION LAYER                        │
│                    (OpenClaw Gateway / API)                     │
└─────────────────────────────────────────────────────────────────┘
                              │
                ┌─────────────┼─────────────┐
                ▼             ▼             ▼
        ┌──────────────┬──────────────┬──────────────┐
        │  REDIS       │  POSTGRESQL  │  OBJECT      │
        │  (Hot Cache) │  (Primary)   │  STORAGE     │
        └──────────────┴──────────────┴──────────────┘
```

### 4.2 Redis (Session State Cache)

**Purpose:** Sub-200ms session lookups for active calls

**Data stored:**
- Active session state (full `VoiceSession` object)
- Last 10 conversation messages per session
- In-flight coordination state (handoffs, constraints)
- Rate limiting counters

**Key patterns:**
```
session:{session_id}           → Hash (VoiceSession)
session:{session_id}:messages  → List (last 10 ConversationMessage)
session:{session_id}:lock      → String (distributed lock for updates)
user:{user_id}:active          → Set (active session_ids)
rate:{user_id}:calls           → String (counter with TTL)
```

**Configuration:**
```
Redis Cluster: 3 primaries + 3 replicas
Eviction policy: allkeys-lru
Max memory: 16GB (estimated 100 concurrent sessions * ~10MB each + headroom)
Persistence: RDB snapshots every 5 minutes + AOF (append-only file)
TTL: Session data expires 1 hour after session.endedAt
```

**Write-through pattern:**
1. Write to PostgreSQL (source of truth)
2. Update Redis cache
3. If Redis write fails, log error but don't block (cache is optional)

### 4.3 PostgreSQL (Primary Persistent Store)

**Purpose:** Durable storage, complex queries, compliance

**Deployment:**
- PostgreSQL 16+ with pgvector extension
- Primary + 2 read replicas
- Point-in-time recovery (PITR) enabled
- Streaming replication for read scaling

**Data stored:**
- All sessions (current + historical)
- All messages (full conversation history)
- Vector embeddings (semantic search)
- Audit logs (immutable, append-only)
- Recording metadata

**Partitioning strategy:**
```sql
-- sessions: Range partition by started_at (monthly)
CREATE TABLE sessions_2026_02 PARTITION OF sessions
  FOR VALUES FROM ('2026-02-01') TO ('2026-03-01');

-- messages: Hash partition by session_id (16 partitions)
CREATE TABLE messages_p0 PARTITION OF messages
  FOR VALUES WITH (MODULUS 16, REMAINDER 0);

-- audit_logs: Range partition by timestamp (daily)
CREATE TABLE audit_logs_2026_02_27 PARTITION OF audit_logs
  FOR VALUES FROM ('2026-02-27') TO ('2026-02-28');
```

### 4.4 Object Storage (S3 / GCS)

**Purpose:** Audio recordings (immutable, large files)

**Structure:**
```
s3://voice-agent-recordings/
  └── {environment}/           # prod, staging, dev
      └── {YYYY}/
          └── {MM}/
              └── {DD}/
                  ├── {session_id}.opus      # Full call recording
                  ├── {session_id}_user_0.opus
                  ├── {session_id}_user_1.opus
                  └── {session_id}_metadata.json
```

**Encryption:**
- Server-side encryption (SSE-KMS) with customer-managed keys
- Separate keys per environment
- Key rotation: Annual

**Lifecycle policies:**
```
Standard storage: First 30 days
Glacier Deep Archive: 31-90 days (compliance retention)
Auto-delete: After retention_policy expires
```

**Access control:**
- Presigned URLs for playback (expire in 1 hour)
- IAM roles for service access (no public bucket)
- Audit logging (S3 access logs → CloudWatch)

---

## 5. Recording & Audit

### 5.1 Recording Pipeline

```
┌─────────────┐
│ Voice Call  │
│  (Twilio)   │
└──────┬──────┘
       │ WebSocket (media stream)
       ▼
┌──────────────────┐
│ Gateway/Recorder │ ← Consent check (session.recording_consent)
│ (OpenClaw)       │
└──────┬───────────┘
       │ Opus encoding (16kHz mono)
       ▼
┌──────────────────┐
│  S3 Upload       │ ← SSE-KMS encryption
│  (async)         │
└──────┬───────────┘
       │
       ▼
┌──────────────────┐
│  DB: recordings  │ ← Insert metadata + delete_after timestamp
│  table           │
└──────────────────┘
```

**Key decisions:**
1. **Consent-first:** No recording without explicit `recording_consent = true`
2. **Separate channel recordings:** User audio + assistant audio stored separately for analysis
3. **Immutable:** Once written to S3, recordings are never modified
4. **Auto-cleanup:** Lifecycle policies enforce retention, but database tracks `delete_after` for compliance queries

### 5.2 Audit Trail Requirements

**Immutability guarantees:**
```sql
-- PostgreSQL rules prevent UPDATE/DELETE
CREATE RULE audit_logs_no_update AS ON UPDATE TO audit_logs DO INSTEAD NOTHING;
CREATE RULE audit_logs_no_delete AS ON DELETE TO audit_logs DO INSTEAD NOTHING;

-- Tamper detection via HMAC signatures
INSERT INTO audit_logs (event_type, payload, signature)
VALUES (
  'message.sent',
  '{"content": "Hello"}',
  encode(hmac('message.sent||{"content": "Hello"}||2026-02-27T17:00:00Z', 'secret_key', 'sha256'), 'hex')
);
```

**Retention policies:**
| Event Type | Retention | Reason |
|------------|-----------|--------|
| `session.*` | 7 years | Compliance (varies by jurisdiction) |
| `message.*` | 7 years | Dispute resolution |
| `escalation.*` | 7 years | Legal/compliance |
| `access.*` | 90 days | Security audit |
| `system.error` | 30 days | Ops debugging |

**Audit log queries:**
```sql
-- All actions for a session
SELECT * FROM audit_logs 
WHERE session_id = 'abc-123' 
ORDER BY timestamp ASC;

-- All escalations in last 7 days
SELECT * FROM audit_logs 
WHERE event_type = 'escalation.triggered'
  AND timestamp > NOW() - INTERVAL '7 days';

-- PII access audit
SELECT * FROM audit_logs 
WHERE sensitive = true 
  AND actor->>'type' = 'admin'
ORDER BY timestamp DESC;
```

---

## 6. Security

### 6.1 Encryption at Rest

| Layer | Method | Key Management |
|-------|--------|----------------|
| **PostgreSQL** | Transparent Data Encryption (TDE) | AWS RDS encryption / GCP CMEK |
| **Redis** | Encryption at rest (Redis Enterprise) | Managed by provider |
| **S3/GCS** | SSE-KMS | Customer-managed keys (CMK) |
| **Backups** | Encrypted snapshots | Same CMK as primary data |

**Implementation:**
```sql
-- PostgreSQL: Encrypted columns for extra sensitivity
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Example: Encrypt user phone numbers
UPDATE sessions 
SET channel_metadata = jsonb_set(
  channel_metadata,
  '{phoneNumber}',
  to_jsonb(encode(encrypt(channel_metadata->>'phoneNumber', 'encryption_key', 'aes'), 'hex'))
);
```

### 6.2 PII Tokenization

**Strategy:** Replace sensitive data with irreversible tokens for analytics while preserving original data in secure vault.

**Tokenized fields:**
- `user_id` (if contains email/phone)
- `channel_metadata.ipAddress`
- `channel_metadata.phoneNumber`
- `messages.content` (if `content_tokenized = true`)

**Flow:**
```
Original PII → Tokenization Service → Token + Vault Entry
              (Vault stores: token → encrypted PII)
```

**Example:**
```typescript
// Before tokenization
{
  userId: "user@example.com",
  channelMetadata: {
    phoneNumber: "+15551234567",
    ipAddress: "203.0.113.42"
  }
}

// After tokenization
{
  userId: "tok_usr_8f3d2a1b9c4e",
  channelMetadata: {
    phoneNumber: "tok_phone_7a2f3b8c1d4e",
    ipAddress: "tok_ip_2b8c3d9e4f1a"
  }
}
```

**Detokenization:** Only authorized services can reverse tokens via vault API.

### 6.3 Role-Based Access Control (RBAC)

**Roles:**
| Role | Permissions |
|------|-------------|
| `agent` | Read active sessions, insert messages, update session state |
| `supervisor` | Read all sessions, escalate, export recordings |
| `analyst` | Read anonymized data, query metrics (no PII) |
| `admin` | Full access, user management, audit log review |
| `system` | Background jobs, data cleanup, replication |

**PostgreSQL row-level security (RLS):**
```sql
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;

-- Agents can only see their assigned sessions
CREATE POLICY agent_sessions ON sessions
  FOR SELECT
  TO agent_role
  USING (agent_id = current_setting('app.current_agent_id'));

-- Analysts see tokenized data only
CREATE POLICY analyst_sessions ON sessions
  FOR SELECT
  TO analyst_role
  USING (true); -- But content is tokenized

-- Admins see everything
CREATE POLICY admin_all ON sessions
  FOR ALL
  TO admin_role
  USING (true);
```

**API authentication:**
- **Agents:** JWT tokens with `agentId` claim
- **Supervisors/Admins:** OAuth2 + MFA
- **System:** Service accounts with rotating API keys

---

## 7. Scalability

### 7.1 Horizontal Scaling Strategy

**Target: 100+ concurrent sessions**

**Bottleneck analysis:**
| Component | Bottleneck | Solution |
|-----------|------------|----------|
| **Session lookup** | PostgreSQL read QPS | Redis cache (sub-200ms) |
| **Message writes** | Single PostgreSQL primary | Hash partitioning (16 partitions) |
| **Vector search** | pgvector query latency | HNSW index + read replicas |
| **Gateway** | Single process | Stateless horizontal scaling (4-8 pods) |
| **Redis** | Memory limit | Cluster mode (3 shards) |

### 7.2 Partitioning Strategy

**sessions table: Range partitioning by `started_at`**
```sql
-- Monthly partitions for archival
CREATE TABLE sessions_2026_02 PARTITION OF sessions
  FOR VALUES FROM ('2026-02-01') TO ('2026-03-01');

-- Automatic partition management via pg_partman or cron
SELECT partman.create_parent('public.sessions', 'started_at', 'native', 'monthly');
```

**messages table: Hash partitioning by `session_id`**
```sql
-- 16 partitions for distributed write load
CREATE TABLE messages (
  message_id UUID PRIMARY KEY,
  session_id UUID NOT NULL,
  ...
) PARTITION BY HASH (session_id);

CREATE TABLE messages_p0 PARTITION OF messages FOR VALUES WITH (MODULUS 16, REMAINDER 0);
CREATE TABLE messages_p1 PARTITION OF messages FOR VALUES WITH (MODULUS 16, REMAINDER 1);
-- ... up to p15
```

**Rationale:**
- Sessions are queried by time range → range partitioning enables partition pruning
- Messages are queried by session_id → hash partitioning distributes writes evenly

### 7.3 Read Replica Strategy

**PostgreSQL:**
- 1 primary (writes)
- 2 read replicas (queries, analytics)

**Routing logic:**
```typescript
// Real-time queries → primary (ensure consistency)
const session = await db.primary.query('SELECT * FROM sessions WHERE session_id = $1', [sessionId]);

// Analytics queries → read replica (eventual consistency OK)
const stats = await db.replica.query('SELECT COUNT(*) FROM sessions WHERE started_at > $1', [yesterday]);

// Vector search → read replica (offload heavy queries)
const similar = await db.replica.query(`
  SELECT content, embedding <=> $1 AS distance
  FROM memory_vectors
  ORDER BY embedding <=> $1
  LIMIT 10
`, [queryEmbedding]);
```

### 7.4 Cache Warming

**Problem:** Cold Redis cache after restart = PostgreSQL query storm

**Solution:** Proactive cache warming
```typescript
// On gateway startup
async function warmCache() {
  // Fetch last 100 active sessions from PostgreSQL
  const activeSessions = await db.query(`
    SELECT * FROM sessions 
    WHERE status = 'active' 
    ORDER BY last_activity_at DESC 
    LIMIT 100
  `);
  
  // Load into Redis
  for (const session of activeSessions) {
    await redis.hset(`session:${session.session_id}`, session);
    await redis.expire(`session:${session.session_id}`, 3600);
  }
}
```

---

## 8. Key Queries & Indexes

### 8.1 Critical Query: Session Lookup (Sub-200ms SLA)

**Query:**
```sql
SELECT * FROM sessions WHERE session_id = $1;
```

**Optimization:**
- Primary key index (automatic)
- **Always hit Redis first** (average: 5ms)
- PostgreSQL fallback only if cache miss (average: 50ms)

**Implementation:**
```typescript
async function getSession(sessionId: string): Promise<VoiceSession | null> {
  // 1. Try Redis (fast path)
  const cached = await redis.hgetall(`session:${sessionId}`);
  if (cached && cached.session_id) {
    return cached as VoiceSession;
  }
  
  // 2. Fallback to PostgreSQL
  const [row] = await db.query('SELECT * FROM sessions WHERE session_id = $1', [sessionId]);
  if (!row) return null;
  
  // 3. Backfill cache
  await redis.hset(`session:${sessionId}`, row);
  await redis.expire(`session:${sessionId}`, 3600);
  
  return row;
}
```

### 8.2 Conversation History Retrieval

**Query:**
```sql
SELECT * FROM messages 
WHERE session_id = $1 
ORDER BY timestamp ASC;
```

**Index:**
```sql
CREATE INDEX idx_messages_session_id ON messages(session_id, timestamp DESC);
```

**Optimization:** Partition pruning (hash partition by session_id) + composite index.

### 8.3 Semantic Search (Vector Similarity)

**Query:**
```sql
SELECT 
  content,
  metadata->>'intent' AS intent,
  embedding <=> $1 AS distance
FROM memory_vectors
WHERE 
  metadata->>'userId' = $2
  AND content_type = 'message'
ORDER BY embedding <=> $1
LIMIT 10;
```

**Index:**
```sql
-- HNSW index for vector similarity (faster than IVFFlat for real-time)
CREATE INDEX idx_memory_vectors_embedding ON memory_vectors 
  USING hnsw (embedding vector_cosine_ops)
  WITH (m = 16, ef_construction = 64);

-- B-tree index for metadata filtering
CREATE INDEX idx_memory_vectors_metadata_userid ON memory_vectors((metadata->>'userId'));
```

**Performance:**
- HNSW: ~50ms for 10M vectors
- IVFFlat: ~200ms (better for batch)
- Brute force: >5s (unusable)

### 8.4 Active Sessions Dashboard

**Query:**
```sql
SELECT 
  agent_id,
  COUNT(*) AS active_count,
  AVG((metrics->>'avgLatencyMs')::numeric) AS avg_latency
FROM sessions
WHERE status = 'active'
GROUP BY agent_id;
```

**Index:**
```sql
CREATE INDEX idx_sessions_status ON sessions(status) WHERE status = 'active';
```

**Optimization:** Partial index (only active sessions) + materialized view for dashboard.

### 8.5 Audit Compliance Query

**Query:**
```sql
-- All events for a user in the last 90 days
SELECT 
  event_type,
  timestamp,
  payload
FROM audit_logs
WHERE 
  user_id = $1
  AND timestamp > NOW() - INTERVAL '90 days'
ORDER BY timestamp DESC;
```

**Index:**
```sql
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id, timestamp DESC) 
  WHERE user_id IS NOT NULL;
```

**Optimization:** Partition pruning (daily partitions) + composite index.

### 8.6 Recording Cleanup Job

**Query:**
```sql
-- Find recordings eligible for deletion
SELECT recording_id, storage_path
FROM recordings
WHERE delete_after < NOW()
  AND NOT deleted;
```

**Index:**
```sql
CREATE INDEX idx_recordings_cleanup ON recordings(delete_after) 
  WHERE delete_after < NOW() + INTERVAL '7 days';
```

**Background job:**
```typescript
async function cleanupRecordings() {
  const expired = await db.query(`
    SELECT recording_id, storage_path 
    FROM recordings 
    WHERE delete_after < NOW() 
    LIMIT 100
  `);
  
  for (const rec of expired) {
    await s3.deleteObject({ Bucket: 'recordings', Key: rec.storage_path });
    await db.query('DELETE FROM recordings WHERE recording_id = $1', [rec.recording_id]);
    await audit.log({ event: 'recording.deleted', recordingId: rec.recording_id });
  }
}
```

---

## 9. Data Flow Examples

### 9.1 New Voice Session

```
1. Client connects (WebRTC/Twilio) → Gateway
2. Gateway creates session:
   - INSERT INTO sessions (...) RETURNING session_id;
   - INSERT INTO audit_logs (event_type='session.started', ...);
   - redis.hset('session:{id}', session);
3. If recording consent:
   - Start recording stream → S3 upload
   - INSERT INTO recordings (...);
```

### 9.2 User Message Flow

```
1. Audio chunk arrives → STT (Deepgram/OpenAI)
2. Transcript ready → Gateway
3. Store message:
   - INSERT INTO messages (session_id, role='user', content=transcript, ...);
   - Embed content → INSERT INTO memory_vectors (...);
   - redis.lpush('session:{id}:messages', message);
4. Route to agent → LLM processes → Response
5. TTS generation → Stream back to client
6. Store assistant message (same as step 3)
```

### 9.3 Agent Handoff

```
1. Coordinator agent triggers handoff:
   - UPDATE sessions SET agent_id='specialist_booking', 
       coordination_state = jsonb_set(..., 'handoffHistory', ...)
     WHERE session_id = $1;
2. Audit log:
   - INSERT INTO audit_logs (event_type='agent.handoff', payload={from, to, reason});
3. Invalidate Redis cache:
   - redis.del('session:{id}');
4. Next message routes to new agent
```

---

## 10. Migration & Rollout

### Phase 1: Foundation (Week 1)
- [ ] Provision PostgreSQL 16 + pgvector
- [ ] Set up Redis Cluster (3 shards)
- [ ] Create base tables (sessions, messages, audit_logs)
- [ ] Implement session CRUD operations

### Phase 2: Vector Search (Week 2)
- [ ] Add memory_vectors table
- [ ] Implement embedding pipeline (OpenAI text-embedding-3-small)
- [ ] Build semantic search queries
- [ ] Test with 10k sample conversations

### Phase 3: Recording & Security (Week 3)
- [ ] S3 bucket setup + lifecycle policies
- [ ] Recording pipeline integration
- [ ] PII tokenization service
- [ ] RBAC policies + RLS

### Phase 4: Scale Testing (Week 4)
- [ ] Load test: 100 concurrent sessions
- [ ] Partition implementation (sessions, messages, audit_logs)
- [ ] Cache warming script
- [ ] Monitoring dashboards (Grafana)

### Phase 5: Production Launch
- [ ] DR plan + backups
- [ ] Compliance audit (GDPR, HIPAA if applicable)
- [ ] Runbook for on-call
- [ ] Go live

---

## 11. Monitoring & Observability

**Key metrics:**
| Metric | Threshold | Alert |
|--------|-----------|-------|
| Session lookup latency (p99) | 200ms | Critical if >500ms |
| Message write latency (p99) | 100ms | Warning if >200ms |
| Redis cache hit rate | >95% | Warning if <90% |
| PostgreSQL connections | <80% max | Critical if >90% |
| Audit log insert rate | N/A | Alert if drops to 0 |
| Recording upload failures | <1% | Warning if >5% |

**Dashboards:**
1. Real-time session count by agent
2. Latency heatmaps (STT, TTS, DB, LLM)
3. Cache hit/miss ratio
4. Database query performance (pg_stat_statements)
5. Storage usage trends (S3, PostgreSQL, Redis)

---

## 12. Appendix: Sample Data

### Sample VoiceSession (JSON)
```json
{
  "sessionId": "018e1234-5678-7abc-def0-123456789abc",
  "userId": "tok_usr_a1b2c3d4e5f6",
  "agentId": "coordinator",
  "channelType": "phone",
  "channelMetadata": {
    "phoneNumber": "tok_phone_7a8b9c0d1e2f",
    "callSid": "CA1234567890abcdef",
    "ipAddress": "tok_ip_3f4e5d6c7b8a"
  },
  "startedAt": "2026-02-27T17:30:00Z",
  "endedAt": null,
  "durationSeconds": null,
  "status": "active",
  "turnCount": 3,
  "lastActivityAt": "2026-02-27T17:31:45Z",
  "currentIntent": "booking",
  "coordinationState": {
    "handoffHistory": [],
    "activeConstraints": ["availability_feb_28", "max_passengers_6"],
    "escalationFlags": []
  },
  "metrics": {
    "avgLatencyMs": 450,
    "sttLatencyMs": 180,
    "ttsLatencyMs": 220,
    "modelLatencyMs": 500,
    "interruptionCount": 0
  },
  "recordingUrl": "s3://recordings/prod/2026/02/27/018e1234-5678-7abc-def0-123456789abc.opus",
  "recordingConsent": true,
  "tags": ["booking", "vip"],
  "createdAt": "2026-02-27T17:30:00Z",
  "updatedAt": "2026-02-27T17:31:45Z"
}
```

### Sample AuditEvent (JSON)
```json
{
  "eventId": "018e9876-5432-7abc-def0-fedcba987654",
  "sessionId": "018e1234-5678-7abc-def0-123456789abc",
  "userId": "tok_usr_a1b2c3d4e5f6",
  "eventType": "agent.handoff",
  "actor": {
    "type": "agent",
    "id": "coordinator",
    "ipAddress": null
  },
  "payload": {
    "fromAgent": "coordinator",
    "toAgent": "specialist_booking",
    "reason": "User intent classified as booking request"
  },
  "sensitive": false,
  "signature": "8a7f6e5d4c3b2a1f0e9d8c7b6a5f4e3d2c1b0a9f8e7d6c5b4a3f2e1d0c9b8a7",
  "timestamp": "2026-02-27T17:31:30Z",
  "serverTimestamp": "2026-02-27T17:31:30.125Z"
}
```

---

**END OF DOCUMENT**
