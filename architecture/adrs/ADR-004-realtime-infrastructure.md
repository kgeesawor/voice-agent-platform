# ADR-004: Real-time Infrastructure

**Status:** Proposed  
**Date:** 2026-02-27  
**Author:** Jarvis (Architect)  
**Deciders:** Kushal, Chewie  
**Bead:** CL-mks

## Context

The Voice Agent Platform requires real-time infrastructure to support:
- 100+ concurrent voice calls with <500ms latency
- Live supervisor dashboard showing all active calls
- Inter-agent coordination and handoffs
- Session state management across distributed workers
- Event streaming for analytics and audit trails
- Horizontal scaling without downtime

Key architectural requirements:
1. **Sub-second event delivery** for voice coordination
2. **Persistent session state** for resumable conversations
3. **Real-time UI updates** for supervisor dashboard
4. **Message bus** for agent-to-agent communication
5. **Scalable** to 1000+ concurrent calls

## Decision Drivers

1. **Latency:** Real-time dashboard updates must be <100ms
2. **Reliability:** No lost events (call state, transcripts, tool executions)
3. **Scalability:** Horizontal scaling for voice workers
4. **Open Source:** 100% open source constraint
5. **Simplicity:** Minimize operational overhead
6. **Observability:** All events queryable for debugging

## Options Considered

### Event Streaming

| Option | License | Latency | Throughput | Persistence | Complexity | Consumer Groups |
|--------|---------|---------|------------|-------------|------------|-----------------|
| **Redis Streams** | BSD | <10ms | ~1M msg/sec | ✅ Yes | Low | ✅ Yes |
| Apache Kafka | Apache 2.0 | 5-20ms | ~5M msg/sec | ✅ Yes | High | ✅ Yes |
| RabbitMQ Streams | MPL | 10-30ms | ~500K msg/sec | ✅ Yes | Medium | ⚠️ Limited |
| NATS JetStream | Apache 2.0 | <5ms | ~2M msg/sec | ✅ Yes | Medium | ✅ Yes |
| WebSocket (direct) | — | <5ms | N/A | ❌ No | Low | ❌ No |

### Session State Storage

| Option | License | Latency (read) | Persistence | TTL Support | Atomic Ops | Clustering |
|--------|---------|----------------|-------------|-------------|------------|------------|
| **Redis** | BSD | <1ms | Optional (AOF/RDB) | ✅ Yes | ✅ Yes | ✅ Yes |
| Memcached | BSD | <1ms | ❌ No | ✅ Yes | ⚠️ Limited | ✅ Yes |
| PostgreSQL | PostgreSQL | 2-10ms | ✅ Yes | ⚠️ App-level | ✅ Yes | ✅ Yes |
| MongoDB | SSPL | 5-20ms | ✅ Yes | ✅ Yes | ✅ Yes | ✅ Yes |

### Real-time Dashboard Transport

| Option | Bi-directional | Browser Support | Reconnect Logic | Backpressure | Scalability |
|--------|----------------|-----------------|-----------------|--------------|-------------|
| **WebSocket** | ✅ | ✅ | Built-in | ⚠️ App-level | ✅ High |
| Server-Sent Events | ❌ (unidirectional) | ✅ | Auto | ❌ No | ✅ High |
| Long Polling | ⚠️ Emulated | ✅ | Manual | ❌ No | ⚠️ Medium |
| WebRTC DataChannel | ✅ | ✅ | Complex | ✅ Yes | ⚠️ Medium |

## Decision

### Primary Stack: Redis Streams + Redis (state) + PostgreSQL (persistence) + WebSocket (dashboard)

```
┌─────────────────────────────────────────────────────────────────────┐
│                         REAL-TIME LAYER                             │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │                    REDIS STREAMS                             │  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐          │  │
│  │  │ call-events │  │ transcripts │  │agent-events │          │  │
│  │  │   stream    │  │   stream    │  │   stream    │          │  │
│  │  └─────────────┘  └─────────────┘  └─────────────┘          │  │
│  │                                                               │  │
│  │  Consumer Groups:                                            │  │
│  │    - voice-workers (process audio)                           │  │
│  │    - analytics-workers (aggregate metrics)                   │  │
│  │    - dashboard-workers (real-time UI)                        │  │
│  │    - persistence-workers (write to PostgreSQL)               │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                  │                                  │
│                                  ▼                                  │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │                    REDIS (SESSION STATE)                     │  │
│  │                                                               │  │
│  │  Keys pattern:                                               │  │
│  │    session:{callId}        → Active call state (TTL 1hr)    │  │
│  │    agent:{agentId}:state   → Agent working memory           │  │
│  │    lock:{callId}:handoff   → Distributed lock for handoffs  │  │
│  │    queue:outbound-calls    → Call queue                     │  │
│  │                                                               │  │
│  │  Data structures:                                            │  │
│  │    HASH    → Session metadata                                │  │
│  │    LIST    → Conversation history (last N turns)            │  │
│  │    ZSET    → Priority queue for call routing                │  │
│  │    PUBSUB  → Low-latency notifications                      │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                  │                                  │
│                                  ▼                                  │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │               POSTGRESQL (PERSISTENT STORAGE)                │  │
│  │                                                               │  │
│  │  Tables:                                                     │  │
│  │    calls          → Call metadata, outcomes                  │  │
│  │    transcripts    → Full conversation history                │  │
│  │    agent_actions  → Tool executions, handoffs                │  │
│  │    recordings     → Audio file metadata                      │  │
│  │    analytics      → Aggregated metrics                       │  │
│  │                                                               │  │
│  │  Extensions:                                                 │  │
│  │    pgvector       → Semantic search on transcripts           │  │
│  │    timescaledb    → Time-series for metrics (optional)       │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                  │                                  │
└──────────────────────────────────┼──────────────────────────────────┘
                                   │
                                   ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      SUPERVISOR DASHBOARD                           │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │                    WEBSOCKET GATEWAY                         │  │
│  │                                                               │  │
│  │  Rooms:                                                      │  │
│  │    ws://dashboard/calls/all       → All active calls         │  │
│  │    ws://dashboard/calls/{callId}  → Specific call detail     │  │
│  │    ws://dashboard/agents/status   → Agent pool status        │  │
│  │                                                               │  │
│  │  Message types:                                              │  │
│  │    - call_started                                            │  │
│  │    - transcript_chunk                                        │  │
│  │    - agent_handoff                                           │  │
│  │    - tool_executed                                           │  │
│  │    - escalation_request                                      │  │
│  │    - call_ended                                              │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                                                     │
│  Event flow:                                                       │
│    1. Voice worker publishes to Redis Stream                      │
│    2. Dashboard worker consumes from stream                       │
│    3. Dashboard worker broadcasts to WebSocket rooms              │
│    4. Browser receives real-time update                           │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

**Rationale:**

1. **Redis Streams over Kafka:**
   - Kafka is overkill for 100-1000 concurrent calls
   - Redis Streams provides persistence + consumer groups at <10ms latency
   - Simpler ops (no ZooKeeper/KRaft cluster)
   - Built-in TTL for automatic cleanup

2. **Redis for Hot State:**
   - Sub-millisecond reads for session lookup
   - Atomic operations for distributed locking (handoffs)
   - PUBSUB for instant notifications (barge-in events)
   - Built-in expiration (TTL) for automatic cleanup

3. **PostgreSQL for Persistence:**
   - ACID guarantees for critical data (calls, transcripts)
   - pgvector for semantic search
   - Mature backup/replication
   - SQL for analytics queries

4. **WebSocket for Dashboard:**
   - Browser-native, no polling overhead
   - Bi-directional (supervisor can intervene)
   - Connection pooling via room pattern

## Architecture Patterns

### Event Streaming Pattern

```typescript
// Publishing events to Redis Streams
interface CallEvent {
  eventId: string;        // UUID
  timestamp: number;      // Unix ms
  callId: string;
  eventType: 'started' | 'transcript' | 'tool_call' | 'handoff' | 'ended';
  payload: Record<string, any>;
}

async function publishEvent(event: CallEvent): Promise<void> {
  await redis.xadd(
    'call-events',
    '*',  // Auto-generate ID
    'event', JSON.stringify(event)
  );
}

// Consuming events with consumer groups
async function consumeEvents(groupName: string, consumerName: string) {
  // Create consumer group (idempotent)
  await redis.xgroup('CREATE', 'call-events', groupName, '$', 'MKSTREAM');
  
  while (true) {
    const events = await redis.xreadgroup(
      'GROUP', groupName, consumerName,
      'COUNT', 100,
      'BLOCK', 1000,  // 1s timeout
      'STREAMS', 'call-events', '>'
    );
    
    for (const [stream, messages] of events) {
      for (const [id, fields] of messages) {
        const event = JSON.parse(fields.event);
        await handleEvent(event);
        
        // Acknowledge processing
        await redis.xack('call-events', groupName, id);
      }
    }
  }
}
```

### Session State Pattern

```typescript
// Active call session in Redis
interface CallSession {
  callId: string;
  calleePhone: string;
  currentAgent: string;
  conversationHistory: Array<{role: 'user' | 'agent', text: string}>;
  context: Record<string, any>;
  startTime: number;
  lastActivity: number;
}

class SessionManager {
  private redis: Redis;
  
  async getSession(callId: string): Promise<CallSession | null> {
    const key = `session:${callId}`;
    const data = await this.redis.hgetall(key);
    if (!data.callId) return null;
    
    return {
      ...data,
      conversationHistory: JSON.parse(data.conversationHistory || '[]'),
      context: JSON.parse(data.context || '{}'),
    };
  }
  
  async updateSession(callId: string, updates: Partial<CallSession>): Promise<void> {
    const key = `session:${callId}`;
    
    // Update hash atomically
    await this.redis.hmset(key, {
      ...updates,
      lastActivity: Date.now(),
    });
    
    // Refresh TTL (1 hour)
    await this.redis.expire(key, 3600);
    
    // Publish update for real-time subscribers
    await this.redis.publish(`session:${callId}:updates`, JSON.stringify(updates));
  }
  
  async endSession(callId: string): Promise<void> {
    const session = await this.getSession(callId);
    if (!session) return;
    
    // 1. Persist to PostgreSQL
    await db.calls.create({
      callId: session.callId,
      calleePhone: session.calleePhone,
      agentPath: session.currentAgent,
      conversationHistory: session.conversationHistory,
      duration: Date.now() - session.startTime,
      outcome: session.context.outcome || 'completed',
    });
    
    // 2. Remove from Redis (async cleanup)
    await this.redis.del(`session:${callId}`);
  }
}
```

### WebSocket Dashboard Pattern

```typescript
// WebSocket gateway with room-based broadcasting
class DashboardGateway {
  private wss: WebSocketServer;
  private rooms: Map<string, Set<WebSocket>>;
  
  constructor() {
    this.rooms = new Map();
    
    // Subscribe to Redis Streams
    this.subscribeToEvents();
  }
  
  private async subscribeToEvents() {
    await consumeEvents('dashboard-workers', process.env.HOSTNAME!, async (event) => {
      // Broadcast to all rooms
      this.broadcast('calls/all', {
        type: event.eventType,
        payload: event.payload,
        timestamp: event.timestamp,
      });
      
      // Broadcast to call-specific room
      this.broadcast(`calls/${event.callId}`, {
        type: event.eventType,
        payload: event.payload,
        timestamp: event.timestamp,
      });
    });
  }
  
  private broadcast(room: string, message: any) {
    const clients = this.rooms.get(room);
    if (!clients) return;
    
    const payload = JSON.stringify(message);
    for (const ws of clients) {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(payload);
      }
    }
  }
  
  handleConnection(ws: WebSocket, room: string) {
    // Add to room
    if (!this.rooms.has(room)) {
      this.rooms.set(room, new Set());
    }
    this.rooms.get(room)!.add(ws);
    
    // Send initial state
    if (room.startsWith('calls/')) {
      const callId = room.split('/')[1];
      if (callId !== 'all') {
        this.sendCallHistory(ws, callId);
      } else {
        this.sendActiveCalls(ws);
      }
    }
    
    // Handle disconnection
    ws.on('close', () => {
      this.rooms.get(room)?.delete(ws);
    });
  }
}
```

### Agent Coordination (Message Bus)

```typescript
// Inter-agent messaging via Redis PUBSUB
interface AgentMessage {
  from: string;           // Sending agent ID
  to: string;             // Target agent ID
  messageType: 'handoff' | 'context_share' | 'escalation';
  payload: any;
  replyTo?: string;       // Redis channel for response
}

class AgentCoordinator {
  async sendMessage(message: AgentMessage): Promise<void> {
    const channel = `agent:${message.to}:inbox`;
    await redis.publish(channel, JSON.stringify(message));
    
    // Also log to Redis Stream for persistence
    await redis.xadd(
      'agent-events',
      '*',
      'event', JSON.stringify({
        eventType: 'agent_message',
        from: message.from,
        to: message.to,
        messageType: message.messageType,
        timestamp: Date.now(),
      })
    );
  }
  
  async requestHandoff(
    callId: string,
    fromAgent: string,
    toAgent: string,
    context: any
  ): Promise<void> {
    // 1. Acquire distributed lock
    const lockKey = `lock:${callId}:handoff`;
    const lockAcquired = await redis.set(lockKey, fromAgent, 'NX', 'EX', 10);
    if (!lockAcquired) {
      throw new Error('Handoff already in progress');
    }
    
    try {
      // 2. Send handoff message
      await this.sendMessage({
        from: fromAgent,
        to: toAgent,
        messageType: 'handoff',
        payload: {
          callId,
          context,
          conversationHistory: await sessionManager.getSession(callId),
        },
      });
      
      // 3. Update session
      await sessionManager.updateSession(callId, {
        currentAgent: toAgent,
        context: {
          ...context,
          handoffFrom: fromAgent,
          handoffTime: Date.now(),
        },
      });
      
      // 4. Publish event for dashboard
      await publishEvent({
        eventId: generateId(),
        timestamp: Date.now(),
        callId,
        eventType: 'handoff',
        payload: { from: fromAgent, to: toAgent },
      });
      
    } finally {
      // 5. Release lock
      await redis.del(lockKey);
    }
  }
}
```

## Scaling Patterns

### Horizontal Scaling Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                      LOAD BALANCER                           │
│                  (NGINX / HAProxy)                           │
└──────────────────────┬───────────────────────────────────────┘
                       │
        ┌──────────────┼──────────────┬──────────────┐
        ▼              ▼              ▼              ▼
┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌─────────────┐
│Voice Worker │ │Voice Worker │ │Voice Worker │ │Voice Worker │
│    Pod 1    │ │    Pod 2    │ │    Pod 3    │ │    Pod 4    │
│             │ │             │ │             │ │             │
│ Handles:    │ │ Handles:    │ │ Handles:    │ │ Handles:    │
│ 25 calls    │ │ 25 calls    │ │ 25 calls    │ │ 25 calls    │
└─────────────┘ └─────────────┘ └─────────────┘ └─────────────┘
        │              │              │              │
        └──────────────┴──────────────┴──────────────┘
                       │
                       ▼
        ┌──────────────────────────────────────┐
        │         REDIS CLUSTER                │
        │  ┌──────────┐  ┌──────────┐         │
        │  │ Master 1 │  │ Master 2 │         │
        │  │ Replica  │  │ Replica  │         │
        │  └──────────┘  └──────────┘         │
        │                                      │
        │  Sharding: By callId hash           │
        │  Replication: 2x (high availability)│
        └──────────────────────────────────────┘
                       │
                       ▼
        ┌──────────────────────────────────────┐
        │      POSTGRESQL PRIMARY              │
        │      + READ REPLICAS                 │
        │                                      │
        │  Write: Primary only                 │
        │  Read: Load-balanced across replicas │
        └──────────────────────────────────────┘
```

**Scaling thresholds:**

| Concurrent Calls | Voice Workers | Redis Nodes | PostgreSQL | WebSocket Gateways |
|------------------|---------------|-------------|------------|--------------------|
| 1-50 | 2 pods | 1 instance | 1 primary | 1 pod |
| 51-100 | 4 pods | 1 instance | 1 primary + 1 replica | 2 pods |
| 101-500 | 20 pods | 3-node cluster | 1 primary + 2 replicas | 4 pods |
| 501-1000 | 40 pods | 6-node cluster | 1 primary + 3 replicas | 8 pods |

### Resource Allocation

```yaml
# Kubernetes deployment for voice worker
apiVersion: apps/v1
kind: Deployment
metadata:
  name: voice-worker
spec:
  replicas: 4  # Auto-scale based on CPU/call count
  template:
    spec:
      containers:
      - name: voice-worker
        image: voice-agent-platform/worker:latest
        resources:
          requests:
            memory: "4Gi"
            cpu: "2000m"
            nvidia.com/gpu: 1  # For STT/TTS
          limits:
            memory: "8Gi"
            cpu: "4000m"
            nvidia.com/gpu: 1
        env:
        - name: REDIS_URL
          value: redis://redis-cluster:6379
        - name: MAX_CONCURRENT_CALLS
          value: "25"  # Per pod limit
```

## Consequences

### Positive
- **Low latency:** Redis Streams <10ms, WebSocket <100ms for dashboard
- **Scalable:** Horizontal scaling for all components
- **Reliable:** Redis persistence + PostgreSQL ACID guarantees
- **Observable:** All events in Redis Streams, queryable in PostgreSQL
- **Simple ops:** Avoid Kafka complexity while keeping performance

### Negative
- **Redis dependency:** Critical path for hot state (mitigated by clustering + AOF)
- **Dual writes:** Both Redis Streams + PostgreSQL (consistency risk)
- **WebSocket complexity:** Connection management, reconnect logic
- **Cost:** Redis Cluster + PostgreSQL replicas adds infra cost

### Neutral
- **Data retention:** Need TTL policies for Redis Streams (keep last 7 days?)
- **Monitoring:** Requires Redis + PostgreSQL + WebSocket metrics
- **Backpressure:** App-level handling for slow consumers

## Related ADRs

- ADR-001: Voice Pipeline Architecture ✅
- ADR-002: Telephony Infrastructure ✅
- ADR-003: Agent Architecture ✅

## References

- Redis Streams: https://redis.io/docs/data-types/streams/
- Redis Best Practices: https://redis.io/docs/management/optimization/
- PostgreSQL pgvector: https://github.com/pgvector/pgvector
- WebSocket scaling patterns: https://socket.io/docs/v4/using-multiple-nodes/
- Distributed locking (Redlock): https://redis.io/docs/manual/patterns/distributed-locks/
