# ADR-002: Telephony Infrastructure

**Status:** Accepted (Updated per Research Synthesis)  
**Date:** 2026-02-27  
**Author:** Jarvis (Architect)  
**Deciders:** Kushal, Chewie  
**Bead:** CL-mks

## Context

The Voice Agent Platform needs to:
- Make outbound phone calls (PSTN)
- Receive inbound calls
- Support browser-based voice (WebRTC)
- Handle 100+ concurrent calls
- Route audio to our voice pipeline (STT/LLM/TTS)
- Support call recording, transfer, and supervision

Key constraint: **100% open source**.

## Decision Drivers

1. **PSTN Support:** Must make/receive real phone calls
2. **WebRTC Support:** Browser-based agents for supervision
3. **Open Source:** No Twilio, Vonage, etc.
4. **Scalability:** 100+ concurrent calls
5. **API-First:** Easy to integrate with our agent layer
6. **Recording:** Compliance requirements

## Options Considered

### Full PBX Solutions

| Option | License | PSTN | WebRTC | Complexity | API |
|--------|---------|------|--------|------------|-----|
| **FreeSWITCH** | MPL 1.1 | ✅ | ✅ | High | C-style |
| Asterisk | GPLv2 | ✅ | ✅ | High | AGI/AMI |
| Kamailio | GPLv2 | ✅ | ✅ | Very High | Routing only |

### Voice API Platforms (Open Source)

| Option | License | PSTN | WebRTC | Complexity | API |
|--------|---------|------|--------|------------|-----|
| **Jambonz** | MIT | ✅ | ✅ | Medium | REST/WebSocket |
| Odin | AGPL | ✅ | ✅ | Medium | REST |
| Fonoster | MIT | ✅ | Limited | Medium | gRPC |

### WebRTC-Only

| Option | License | PSTN | WebRTC | Complexity | API |
|--------|---------|------|--------|------------|-----|
| **LiveKit** | Apache 2.0 | ❌ | ✅ | Low | REST/SDK |
| Janus | GPLv3 | ❌ | ✅ | Medium | HTTP/WS |
| mediasoup | ISC | ❌ | ✅ | High | Node.js |

## Decision

### Primary: Jambonz + SIP Trunking

```
┌──────────────────────────────────────────────────────────────────┐
│                        JAMBONZ CLUSTER                           │
│  ┌────────────────┐  ┌────────────────┐  ┌────────────────────┐ │
│  │  SBC (SIP      │  │  Feature       │  │  Media Server      │ │
│  │  Session       │  │  Server        │  │  (recording,       │ │
│  │  Controller)   │  │  (call logic)  │  │  transcoding)      │ │
│  └────────────────┘  └────────────────┘  └────────────────────┘ │
└──────────────────────────────────────────────────────────────────┘
         │                    │                    │
         │ SIP                │ REST/WS            │ RTP/Audio
         ▼                    ▼                    ▼
┌─────────────────┐   ┌─────────────────┐   ┌─────────────────┐
│  SIP Trunk      │   │  Our Gateway    │   │  Voice Pipeline │
│  (Twilio/Telnyx │   │  (OpenClaw)     │   │  (STT/LLM/TTS)  │
│  /Bandwidth)    │   │                 │   │                 │
└─────────────────┘   └─────────────────┘   └─────────────────┘
```

**Why Jambonz:**
1. **MIT License** — Most permissive, no viral concerns
2. **Built on FreeSWITCH** — Production-proven media handling
3. **REST/WebSocket API** — Modern, easy to integrate
4. **Kubernetes-native** — Horizontal scaling out of box
5. **Recording built-in** — Compliance ready
6. **Active development** — drachtio team maintains it

### Secondary: LiveKit for Browser Voice

```
┌──────────────────────────────────────────────────────────────────┐
│                     LIVEKIT CLUSTER                              │
│  ┌────────────────┐  ┌────────────────┐  ┌────────────────────┐ │
│  │  Room Server   │  │  Media Router  │  │  Egress (record)   │ │
│  └────────────────┘  └────────────────┘  └────────────────────┘ │
└──────────────────────────────────────────────────────────────────┘
         │                                        │
         │ WebSocket                              │ Audio
         ▼                                        ▼
┌─────────────────────────────────┐       ┌─────────────────┐
│  Browser Clients                │       │  Voice Pipeline │
│  - Supervisor dashboard         │       │  (STT/LLM/TTS)  │
│  - Agent testing console        │       │                 │
└─────────────────────────────────┘       └─────────────────┘
```

**Why LiveKit for browser:**
1. **Apache 2.0** — Permissive license
2. **WebRTC-native** — Best browser experience
3. **Excellent SDKs** — React, JS, Python
4. **Room-based model** — Perfect for supervision (multiple listeners per call)

## Architecture

### Call Flow: Outbound Call

```
┌─────────┐    ┌─────────┐    ┌─────────┐    ┌─────────┐    ┌─────────┐
│  Task   │───▶│ Gateway │───▶│ Jambonz │───▶│   SIP   │───▶│ Callee  │
│ Manager │    │ (Agent) │    │   API   │    │  Trunk  │    │ (Phone) │
└─────────┘    └─────────┘    └─────────┘    └─────────┘    └─────────┘
                    │              │              │
                    ▼              ▼              │
              ┌─────────┐    ┌─────────┐          │
              │  Voice  │◀───│  Audio  │◀─────────┘
              │Pipeline │    │ Bridge  │    (RTP bidirectional)
              └─────────┘    └─────────┘
```

### Jambonz Integration API

```typescript
// Initiate outbound call
const call = await jambonz.calls.create({
  from: "+14155551234",
  to: "+14155555678",
  callWebhook: "https://our-gateway.com/webhooks/jambonz/call-status",
  speechCredentials: {
    // Optional: Jambonz can handle STT/TTS if we want
    // But we'll use our own pipeline for control
  },
  record: true,
});

// Jambonz webhooks deliver audio frames
app.post("/webhooks/jambonz/audio", async (req, res) => {
  const audioFrame = req.body;
  const response = await voicePipeline.process(audioFrame);
  res.json({
    play: { url: response.audioUrl }
  });
});
```

### SIP Trunk Providers (Open Interconnect)

| Provider | Cost/min | Quality | Notes |
|----------|----------|---------|-------|
| Telnyx | $0.007 | Excellent | Developer-friendly, global |
| Bandwidth | $0.009 | Excellent | Enterprise, US focus |
| Twilio | $0.013 | Excellent | Most docs, but expensive |
| VoIP.ms | $0.005 | Good | Budget option |
| SignalWire | $0.008 | Excellent | FreeSWITCH team's company |

**Recommendation:** Start with Telnyx or SignalWire (best docs for developers).

## Deployment

### Kubernetes Architecture

```yaml
# Jambonz deployment
apiVersion: apps/v1
kind: Deployment
metadata:
  name: jambonz-feature-server
spec:
  replicas: 3  # Scale horizontally
  template:
    spec:
      containers:
      - name: feature-server
        image: jambonz/feature-server:latest
        ports:
        - containerPort: 3000  # HTTP API
        - containerPort: 5060  # SIP
        env:
        - name: JAMBONZ_REDIS_HOST
          value: redis-cluster
        - name: JAMBONZ_MYSQL_HOST
          value: mysql-primary
```

### Scaling Considerations

| Component | Scale Unit | Limit per Instance |
|-----------|------------|-------------------|
| SBC (drachtio) | Pod replica | ~500 concurrent calls |
| Feature Server | Pod replica | ~200 concurrent calls |
| Media Server | Pod replica | ~100 concurrent calls (CPU bound) |
| LiveKit SFU | Pod replica | ~1000 participants |

**For 100 concurrent calls:** 2-3 Jambonz pods, 1-2 LiveKit pods.

## Consequences

### Positive
- Full PSTN support with open source stack
- Modern REST/WebSocket API (vs raw SIP)
- Recording, transfer, conferencing built-in
- LiveKit provides excellent browser experience
- Clear separation: Jambonz for PSTN, LiveKit for WebRTC

### Negative
- Two systems to operate (Jambonz + LiveKit)
- SIP trunking still requires vendor relationship
- Jambonz learning curve (though easier than raw FreeSWITCH)

### Neutral
- Need Redis + MySQL for Jambonz state
- Kubernetes recommended but not required

## Related ADRs

- ADR-001: Voice Pipeline Architecture ✅
- ADR-003: Agent Architecture (pending)
- ADR-004: Real-time Infrastructure (pending)

## References

- Jambonz: https://jambonz.org
- LiveKit: https://livekit.io
- drachtio (Jambonz's SIP server): https://drachtio.org
- FreeSWITCH: https://freeswitch.com
