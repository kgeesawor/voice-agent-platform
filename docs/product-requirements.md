# Voice Agent MVP — Product Requirements

**Bead:** CL-mks  
**Owner:** Picard (Product)  
**Created:** 2026-02-27  
**Status:** Draft v1

---

## Executive Summary

A real-time voice agent coordination system for complex task automation: booking ships, scheduling shifts, managing multi-party coordination. Agents make calls, negotiate, and execute — humans supervise and intervene when needed.

**The pitch:** "50 autonomous agents making calls, one human watching the dashboard."

---

## 1. MVP Scope — What's the Minimum to Showcase?

### The Demo Scenario

**Pick ONE domain and nail it.** For MVP, I recommend **Shift Scheduling** over Ship Booking because:

| Factor | Shift Scheduling | Ship Booking |
|--------|------------------|--------------|
| Complexity | Lower (single constraint: availability) | Higher (rate, capacity, dates, insurance) |
| Demo length | Faster (1-2 calls to fill a shift) | Slower (multi-call negotiation) |
| Relatability | Universal (everyone understands scheduling) | Niche (requires domain context) |
| Wow factor | Equal | Equal |

**MVP Demo:** An agent calls 2-3 people to fill a shift, handles "no" gracefully, escalates edge cases to a human supervisor who can intervene via dashboard.

### MVP Features (Must Ship)

| Feature | Why It's Core |
|---------|---------------|
| **Voice call initiation** | The fundamental capability — agent makes outbound calls |
| **Real-time transcript** | Human can see what's being said without listening |
| **Turn detection + natural conversation** | Agent responds intelligently, not robotically |
| **Single task completion** | End-to-end: agent fills a shift from start to finish |
| **Human intervention** | Supervisor can pause, take over, or redirect agent |
| **Outcome logging** | What happened, what was agreed, audit trail |

### MVP Non-Features (Explicitly Cut)

| Feature | Why It's Cut | When to Add |
|---------|--------------|-------------|
| Inbound calls | Outbound demonstrates the hard part | V2 |
| Multi-agent coordination | Too complex; one agent per task for MVP | V2 |
| Multi-language | English-only for MVP | V2 |
| Mobile supervisor app | Web dashboard sufficient | V2 |
| Complex constraint solving | Simple availability check only | V2 |
| Full ship booking workflow | Too many moving parts | V2 or separate demo |

---

## 2. User Stories — Core Use Cases

### Primary Persona: Operations Supervisor

> **Sarah** manages shift scheduling for a warehouse. She currently spends 2 hours/day calling workers to fill open shifts. She needs agents to handle the calls while she focuses on exceptions.

### User Story 1: Fill an Open Shift (Happy Path)

```gherkin
AS an operations supervisor
I WANT an agent to call available workers and fill an open shift
SO THAT I don't have to make 10 calls myself

GIVEN an open shift (Wednesday morning, 6am-2pm)
AND a list of 5 available workers
WHEN I assign the task to an agent
THEN the agent calls workers in priority order
AND conducts a natural voice conversation
AND confirms the shift when someone accepts
AND logs the outcome
AND notifies me of completion
```

**Acceptance Criteria:**
- [ ] Agent makes outbound call via Twilio
- [ ] Agent introduces itself ("Hi, this is the scheduling system...")
- [ ] Agent explains the shift (date, time, role)
- [ ] Agent handles "yes" → confirms, thanks, ends call
- [ ] Agent handles "no" → thanks, moves to next candidate
- [ ] Agent handles "maybe/questions" → answers simple questions OR escalates
- [ ] All calls logged with transcript
- [ ] Dashboard shows progress in real-time

### User Story 2: Handle Rejection Gracefully

```gherkin
AS an operations supervisor
I WANT the agent to handle "no" responses without being awkward
SO THAT we maintain good relationships with workers

GIVEN an agent is calling a worker about a shift
WHEN the worker says they can't make it
THEN the agent thanks them politely
AND asks if they'd like to be called for other shifts (optional)
AND ends the call gracefully
AND moves to the next candidate
```

**Acceptance Criteria:**
- [ ] Agent detects rejection intent (various phrasings)
- [ ] Agent responds politely ("No problem, thanks for letting me know")
- [ ] Agent doesn't argue or pressure
- [ ] Call ends naturally, not abruptly
- [ ] Worker marked as "declined" in dashboard

### User Story 3: Escalate Ambiguity

```gherkin
AS an operations supervisor
I WANT the agent to escalate when it's unsure
SO THAT I can handle edge cases humans are better at

GIVEN an agent is on a call
WHEN the worker asks a question the agent can't answer
  OR the worker expresses a concern
  OR the worker wants to negotiate terms
THEN the agent flags the call for human attention
AND offers to have a human call back
OR transfers to the supervisor if they're available
```

**Acceptance Criteria:**
- [ ] Agent detects uncertainty (question outside knowledge, emotional response)
- [ ] Agent surfaces alert in dashboard (visual + optional audio)
- [ ] Supervisor can listen in, take over, or send instruction
- [ ] Agent can say "Let me have someone call you back about that"
- [ ] Escalation logged with context

### User Story 4: Monitor Multiple Tasks

```gherkin
AS an operations supervisor
I WANT to see all active agent calls on one dashboard
SO THAT I can intervene where needed and let the rest run

GIVEN 5 agents are making calls simultaneously
WHEN I open the dashboard
THEN I see all active calls with status (ringing, connected, done)
AND I see real-time transcripts for each
AND calls needing attention are highlighted
AND I can click into any call for details
```

**Acceptance Criteria:**
- [ ] Dashboard shows all active operations
- [ ] Status indicators (idle, calling, connected, needs attention, complete)
- [ ] Exception queue at top (things needing human action)
- [ ] Click to expand any operation
- [ ] Live transcript visible without audio playback
- [ ] One-click intervention options

### User Story 5: Intervene Mid-Call

```gherkin
AS an operations supervisor
I WANT to interrupt or redirect an agent mid-call
SO THAT I can prevent bad outcomes or close important deals

GIVEN an agent is on a live call
WHEN I click "Intervene"
THEN I see options:
  - Whisper to agent (they hear, caller doesn't)
  - Take over call (I speak, agent muted)
  - Send instruction (agent incorporates into next response)
  - End call (graceful hangup)
```

**Acceptance Criteria:**
- [ ] Supervisor can join call audio in listen-only mode
- [ ] Supervisor can take over (agent stops, supervisor speaks)
- [ ] Supervisor can whisper (one-way audio to agent)
- [ ] Supervisor can send text instruction (agent incorporates)
- [ ] All interventions logged

---

## 3. Success Criteria — What Defines a Successful Demo?

### Quantitative Success Metrics

| Metric | Target | Why It Matters |
|--------|--------|----------------|
| **End-to-end latency** | <1.5s | Natural conversation feels real |
| **Task completion rate** | >80% | Agent can actually finish the job |
| **Escalation rate** | 10-20% | Low = too autonomous; high = too timid |
| **Human intervention time** | <30s | Dashboard enables fast action |
| **Demo duration** | 5-7 minutes | Investor attention span |

### Qualitative Success Criteria

| Criterion | How to Evaluate |
|-----------|-----------------|
| **"Feels like a real call"** | Observer can't immediately tell it's AI |
| **"I'd trust it to do my calls"** | Demo audience would use it |
| **"Dashboard makes sense"** | No explanation needed for basic actions |
| **"I know what's happening"** | Supervisor never feels blind |
| **"I can take control"** | Intervention is fast and intuitive |

### Demo Checklist

**Before demo:**
- [ ] Test environment works (Twilio, OpenClaw, STT/TTS all connected)
- [ ] Demo phone numbers set up (call yourself or a team member)
- [ ] Dashboard loads without errors
- [ ] Agent persona configured (name, voice, personality)

**During demo (scripted moments):**
1. **Show the problem:** "Sarah makes 10 calls/day to fill shifts. Let's automate that."
2. **Initiate task:** Create a shift, assign to agent, watch it start calling.
3. **Happy path:** First call says yes. Show confirmation flow.
4. **Rejection:** Second call says no. Show graceful handling.
5. **Edge case:** Third call asks a question. Show escalation + human intervention.
6. **Dashboard tour:** Show oversight view, exception queue, audit log.

**Wow moments to hit:**
- Agent introduces itself naturally (not robotic)
- Agent handles "um, let me check my calendar" (understands pause ≠ answer)
- Human takes over seamlessly (no awkward transition)
- Dashboard shows everything without overwhelming

---

## 4. Feature Prioritization

### P0: Must Have for Demo

| Feature | Owner | Effort | Notes |
|---------|-------|--------|-------|
| Outbound voice call (Twilio) | Chewie | M | Core capability |
| STT streaming (Deepgram Flux) | Chewie | M | Turn detection built-in |
| TTS streaming (OpenAI/ElevenLabs) | Chewie | M | Low latency critical |
| LLM integration (OpenAI) | Chewie | S | Streaming response |
| Basic conversation loop | Chewie | M | Listen → think → speak |
| Dashboard: task list | Luna/Arwen | M | Show all operations |
| Dashboard: live transcript | Luna/Arwen | M | Real-time text |
| Dashboard: status indicators | Luna/Arwen | S | Visual state machine |
| Simple task: shift scheduling | Picard | S | Script the flow |
| Outcome logging | Chewie | S | What happened |

### P1: Should Have for Demo

| Feature | Owner | Effort | Notes |
|---------|-------|--------|-------|
| Human intervention (take over) | Chewie | M | Join call audio |
| Exception queue | Luna/Arwen | S | Highlighted attention items |
| Agent persona customization | Picard | S | Name, voice style |
| Escalation detection | Chewie | M | When to flag human |
| Call recording + playback | Chewie | M | Audit trail |
| Multiple concurrent calls | Chewie | M | Show scale |

### P2: Nice to Have for Demo

| Feature | Owner | Effort | Notes |
|---------|-------|--------|-------|
| Whisper mode | Chewie | M | One-way audio |
| Send instruction mid-call | Chewie | M | Text → agent behavior |
| Detailed analytics | Yoda | M | Time, cost, success |
| Multi-language | Chewie | L | Complex |
| Mobile dashboard | Luna | L | Can wait |

### P3: Post-MVP

| Feature | Notes |
|---------|-------|
| Inbound call handling | Webhook setup, routing |
| Complex constraint solving | Multi-variable optimization |
| Ship booking workflow | Full domain implementation |
| Multi-agent coordination | Handoffs, parallel work |
| Calendar integration | Sync with Google/Outlook |
| CRM integration | Salesforce, HubSpot |

---

## 5. Technical Constraints

### Latency Budget

Total round-trip must be <1.5s for natural feel:

| Component | Budget | Notes |
|-----------|--------|-------|
| Audio capture → server | 100ms | WebSocket/Twilio Media Streams |
| STT processing | 200ms | Deepgram Flux |
| LLM inference | 500ms | GPT-4.1 streaming, first token |
| TTS synthesis | 300ms | First audio chunk |
| Audio playback | 100ms | Buffer |
| **Total** | **1200ms** | Buffer: 300ms |

### Provider Recommendations

Based on research:

| Component | Provider | Cost/hr | Latency |
|-----------|----------|---------|---------|
| **STT** | Deepgram Flux | $0.46 | ~150ms |
| **LLM** | OpenAI GPT-4.1 | ~$2-5 | ~400ms |
| **TTS** | OpenAI gpt-4o-mini-tts | ~$0.50 | ~250ms |
| **Telephony** | Twilio + Media Streams | ~$0.55 | ~80ms |
| **Total** | | ~$4-6/hr | ~880ms |

### Alternative: OpenAI Realtime API

For lowest latency (~250-600ms total), consider:
- All-in-one STT + LLM + TTS
- ~$1.50/hr (mini model)
- Less control, but fastest time-to-market

---

## 6. Open Questions

| Question | Impact | Owner |
|----------|--------|-------|
| Should we demo shift scheduling or ship booking? | Defines demo script | Kushal |
| Real phone calls or simulated? | Twilio setup needed | Chewie |
| One agent or multiple concurrent? | Complexity | Chewie |
| Custom voice or stock ElevenLabs? | Voice design | Luna/Picard |
| How much intervention UI is needed for MVP? | Dashboard scope | Luna |

---

## 7. Timeline Estimate

**Assuming one week sprint:**

| Day | Focus |
|-----|-------|
| Day 1-2 | Voice pipeline (Twilio → STT → LLM → TTS) |
| Day 3 | Conversation loop, turn detection, basic script |
| Day 4 | Dashboard: task list, transcript, status |
| Day 5 | Integration, basic intervention |
| Day 6 | Polish, demo script, dry run |
| Day 7 | Demo day |

**Risk:** Voice pipeline integration is the longest pole. If Day 2 isn't working, scope down to simulated audio.

---

## 8. Success Definition

**MVP is successful if:**

1. An agent makes a real phone call
2. The conversation sounds natural (not robotic)
3. The agent completes or escalates appropriately
4. A supervisor can see and intervene via dashboard
5. The demo takes <7 minutes and leaves audience wanting more

**The pitch we're validating:**
> "AI agents that make phone calls, negotiate, and get things done — while humans focus on exceptions."

---

*"Make it so."* — Picard 🖖
