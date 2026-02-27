# Voice Agent MVP — UX Concepts

**Designer:** Luna 🎭  
**Bead:** CL-mks  
**Created:** 2026-02-27  
**Status:** Initial Concepts

---

## Design Philosophy

This isn't a chatbot interface. It's a **coordination cockpit** — a place where humans oversee autonomous agents handling complex, real-world tasks. The core tension:

> **Autonomy vs. Oversight**  
> Agents need freedom to work efficiently. Humans need confidence nothing's going wrong.

The solution: **Exception-based attention**. The UI should be calm when things are fine, insistent when intervention is needed.

---

## 1. Voice + Text Hybrid Patterns

### The Challenge

Voice conversations are ephemeral. Text is persistent. How do you bridge them?

### Pattern 1: Live Transcript + Action Cards

```
┌─────────────────────────────────────────────────────────────────┐
│  🔴 LIVE  Call with: Marina Bay Shipping                 12:47 │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Agent: "I'm calling to book container space for 40 TEUs        │
│          departing Singapore March 15th, destination Rotterdam."│
│                                                                 │
│  Marina: "Let me check availability... We have space on the     │
│           MV Northern Star, departure March 16th. Would that    │
│           work?"                                                │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ 📋 ACTION DETECTED                                       │   │
│  │                                                          │   │
│  │ Offer: MV Northern Star                                  │   │
│  │ Departure: March 16 (1 day later than requested)         │   │
│  │ Capacity: 40 TEU ✓                                       │   │
│  │                                                          │   │
│  │ [Accept] [Counter-offer] [Escalate to Human]             │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  Agent: "March 16th would be acceptable. What's the rate        │
│          per TEU?"                                              │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

**Key elements:**
- **Live indicator** — Red dot, pulsing when audio active
- **Rolling transcript** — Auto-scrolling, searchable
- **Action cards** — Extracted decisions/offers, structured for quick review
- **Inline controls** — Accept/reject without leaving context

### Pattern 2: Dual-Mode Display

```
┌─────────────────────────────────┬───────────────────────────────┐
│         🎧 AUDIO MODE           │         📝 SUMMARY MODE       │
├─────────────────────────────────┼───────────────────────────────┤
│                                 │                               │
│  [Waveform visualization]       │  Call: Marina Bay Shipping    │
│                                 │  Duration: 4:32               │
│  ▶️ Playing...  ━━━━━━━━━○──    │  Status: Negotiating          │
│                                 │                               │
│  "...forty TEUs departing       │  ┌─ AGREED ─────────────────┐ │
│   Singapore..."                 │  │ • 40 TEU capacity        │ │
│                                 │  │ • Singapore → Rotterdam  │ │
│                                 │  └──────────────────────────┘ │
│                                 │                               │
│                                 │  ┌─ PENDING ────────────────┐ │
│                                 │  │ • Departure date         │ │
│                                 │  │ • Rate per TEU           │ │
│                                 │  │ • Insurance options      │ │
│                                 │  └──────────────────────────┘ │
│                                 │                               │
│                                 │  ┌─ BLOCKERS ───────────────┐ │
│                                 │  │ (none detected)          │ │
│                                 │  └──────────────────────────┘ │
│                                 │                               │
└─────────────────────────────────┴───────────────────────────────┘
```

**Key insight:** Some users want to *hear* the conversation. Others want the *gist*. Support both.

### Pattern 3: Voice-First with Text Fallback

For operators who are also on calls:

```
┌────────────────────────────────────────────────────────────────┐
│  👂 LISTENING MODE                              [Tap to speak] │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│         ╭──────────────────────────────────────╮               │
│         │                                      │               │
│         │           📞 Marina Bay              │               │
│         │                                      │               │
│         │    "March 16th at $2,400 per TEU"    │               │
│         │                                      │               │
│         │         ● ● ● (3 items pending)      │               │
│         │                                      │               │
│         ╰──────────────────────────────────────╯               │
│                                                                │
│    [👍 Approve]    [✋ Hold]    [🎤 Intervene]                  │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

**Minimal visual footprint** — human can glance, tap, return to their own work.

---

## 2. Human Oversight Patterns

### The Core Question

> How do you supervise 50 concurrent agent calls without going insane?

### Pattern 1: Exception-Based Dashboard

**Default state: Calm**

```
┌────────────────────────────────────────────────────────────────┐
│  VOICE OPERATIONS                              Feb 27, 2026    │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐ │
│  │  📞 47          │  │  ✅ 234         │  │  ⚠️ 2           │ │
│  │  Active Calls   │  │  Completed Today │  │  Need Review    │ │
│  │                 │  │                 │  │                 │ │
│  │  All nominal    │  │  98% success    │  │  [View →]       │ │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘ │
│                                                                │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │ ATTENTION QUEUE                                     2 ⚠️ │  │
│  ├──────────────────────────────────────────────────────────┤  │
│  │                                                          │  │
│  │  🔴 Booking #4521 — Rate exceeds budget by 15%           │  │
│  │     Agent requests approval to proceed                   │  │
│  │     [Approve] [Reject] [Renegotiate]            2m ago   │  │
│  │                                                          │  │
│  │  🟡 Booking #4518 — Counterparty requested callback      │  │
│  │     Scheduled for 3:00 PM                                │  │
│  │     [Confirm] [Reschedule]                      15m ago  │  │
│  │                                                          │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                │
│  Everything else is proceeding automatically.                  │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

**Design principle:** Only surface what requires human judgment.

### Pattern 2: Escalation Levels

```
LEVEL 0: AUTO-RESOLVE
  Agent handles entirely. Human sees summary later.
  Examples: Standard booking, schedule confirmation

LEVEL 1: INFORM
  Agent proceeds but logs for human review.
  Examples: Minor date changes, standard discounts

LEVEL 2: ADVISE
  Agent shows human what it's about to do.
  Human can intervene within 30 seconds, else auto-proceed.
  Examples: Non-standard terms, new vendors

LEVEL 3: APPROVE
  Agent pauses, waits for explicit human approval.
  Examples: Budget overruns, contract changes, escalations

LEVEL 4: HAND-OFF
  Agent transfers call to human entirely.
  Examples: Complaints, legal issues, VIP clients
```

Visual representation:

```
┌────────────────────────────────────────────────────────────┐
│  Escalation Policy: Shipping Bookings                      │
├────────────────────────────────────────────────────────────┤
│                                                            │
│  Budget variance:                                          │
│    ├─ < 5%    → AUTO       (Level 0)                       │
│    ├─ 5-10%   → INFORM     (Level 1)                       │
│    ├─ 10-20%  → ADVISE     (Level 2)   ← current call      │
│    └─ > 20%   → APPROVE    (Level 3)                       │
│                                                            │
│  New vendor:            APPROVE    (Level 3)               │
│  Contract modification: APPROVE    (Level 3)               │
│  Customer complaint:    HAND-OFF   (Level 4)               │
│                                                            │
│  [Edit Policy]                                             │
└────────────────────────────────────────────────────────────┘
```

### Pattern 3: Confidence Indicator

Agents should show *why* they're acting, and how sure they are:

```
┌────────────────────────────────────────────────────────────┐
│  AGENT DECISION                                            │
├────────────────────────────────────────────────────────────┤
│                                                            │
│  Action: Accept March 16 departure                         │
│                                                            │
│  Confidence: ████████░░ 82%                                │
│                                                            │
│  Reasoning:                                                │
│    ✓ Within 3-day flexibility window                       │
│    ✓ Meets cargo deadline (March 25)                       │
│    ✓ Preferred carrier                                     │
│    ⚠ 1 day later than ideal (minor penalty)                │
│                                                            │
│  [Proceed] [Override] [Ask Agent to Explain]               │
│                                                            │
└────────────────────────────────────────────────────────────┘
```

---

## 3. Dashboard Concepts

### Concept A: Mission Control

For operations centers managing many concurrent tasks:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  🛰️ MISSION CONTROL                                        Feb 27 14:32    │
├────────────────────────────┬────────────────────────────────────────────────┤
│                            │                                                │
│  ACTIVE OPERATIONS         │  SELECTED: Booking #4521                       │
│                            │                                                │
│  ┌────────────────────┐    │  ┌─────────────────────────────────────────┐   │
│  │ 🟢 #4522 Booking   │    │  │ 📞 LIVE CALL                            │   │
│  │    Shanghai→LA     │    │  │                                         │   │
│  │    Auto-proceeding │    │  │ Marina Bay Shipping                     │   │
│  └────────────────────┘    │  │ Duration: 4:32                          │   │
│                            │  │                                         │   │
│  ┌────────────────────┐    │  │ "...forty TEUs at twenty-four           │   │
│  │ 🟡 #4521 Booking   │◄───┤  │  hundred per unit..."                   │   │
│  │    Singapore→Rott  │    │  │                                         │   │
│  │    ⚠️ Over budget   │    │  └─────────────────────────────────────────┘   │
│  └────────────────────┘    │                                                │
│                            │  ┌─────────────────────────────────────────┐   │
│  ┌────────────────────┐    │  │ 📊 TASK PROGRESS                        │   │
│  │ 🟢 #4520 Booking   │    │  │                                         │   │
│  │    Tokyo→Vancouver │    │  │ ✓ Identify carrier     ✓ Get quote      │   │
│  │    Finalizing      │    │  │ ✓ Negotiate rate       ○ Confirm booking│   │
│  └────────────────────┘    │  │ ○ Send documentation   ○ Get confirmation│  │
│                            │  │                                         │   │
│  ┌────────────────────┐    │  └─────────────────────────────────────────┘   │
│  │ 🔵 #4519 Schedule  │    │                                                │
│  │    Shift coverage  │    │  ┌─────────────────────────────────────────┐   │
│  │    3 calls queued  │    │  │ ⚠️ DECISION REQUIRED                     │   │
│  └────────────────────┘    │  │                                         │   │
│                            │  │ Rate: $2,400/TEU (Budget: $2,100)       │   │
│  + 43 more operations      │  │ Variance: +14.3%                        │   │
│  (all nominal)             │  │                                         │   │
│                            │  │ [✓ Approve] [✗ Reject] [↩ Renegotiate]  │   │
│  [View All]                │  │                                         │   │
│                            │  └─────────────────────────────────────────┘   │
├────────────────────────────┴────────────────────────────────────────────────┤
│  📈 TODAY: 234 completed │ 98% success │ Avg 4.2 min/task │ $0 escalated   │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Concept B: Timeline View

For understanding task flow and bottlenecks:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  📅 TIMELINE VIEW                                        Booking #4521     │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  14:20        14:25        14:30        14:35        14:40        NOW       │
│    │            │            │            │            │            │       │
│    ▼            ▼            ▼            ▼            ▼            ▼       │
│    ┌────────────┬────────────┬────────────┬────────────┬────────────┐       │
│    │  RESEARCH  │  CALL #1   │   WAIT     │  CALL #2   │  DECISION  │       │
│    │ 🤖 Agent   │ 🤖+📞      │   ⏳       │ 🤖+📞      │  ⚠️ HUMAN  │       │
│    │            │            │            │            │    NEEDED  │       │
│    │ Found 3    │ Marina Bay │ Callback   │ Rate nego  │            │       │
│    │ carriers   │ available  │ scheduled  │ $2,400/TEU │            │       │
│    └────────────┴────────────┴────────────┴────────────┴────────────┘       │
│                                                                             │
│  Agents involved: 🤖 Booking-Agent-7                                        │
│  Calls: 2 (8 min total)                                                     │
│  Human interventions: 0 (1 pending)                                         │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Concept C: Relationship Map

For complex multi-party coordination:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  🕸️ COORDINATION MAP                                     Shift Schedule    │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│                          ┌─────────────┐                                    │
│                          │   MANAGER   │                                    │
│                          │   (human)   │                                    │
│                          └──────┬──────┘                                    │
│                                 │ approved                                  │
│                                 ▼                                           │
│                          ┌─────────────┐                                    │
│                          │ 🤖 COORD    │                                    │
│                          │   AGENT     │                                    │
│                          └──────┬──────┘                                    │
│                    ┌────────────┼────────────┐                              │
│                    ▼            ▼            ▼                              │
│             ┌──────────┐ ┌──────────┐ ┌──────────┐                          │
│             │ 📞 Sarah │ │ 📞 Mike  │ │ 📞 Priya │                          │
│             │ ✓ conf.  │ │ ⏳ wait  │ │ 🔴 live  │                          │
│             └──────────┘ └──────────┘ └──────────┘                          │
│                                                                             │
│  Status: 1 confirmed, 1 calling, 1 waiting                                  │
│  Coverage: 2/3 shifts filled                                                │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 4. Complex Workflow Interactions

### Workflow: Ship Booking

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  🚢 BOOKING WORKFLOW                                        #4521          │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  PHASE 1: REQUIREMENTS              PHASE 2: SOURCING                       │
│  ┌─────────────────────────┐        ┌─────────────────────────┐             │
│  │ ✓ Cargo type: Container │        │ ✓ Query 3 carriers      │             │
│  │ ✓ Volume: 40 TEU        │   ──►  │ ✓ Get availability      │             │
│  │ ✓ Origin: Singapore     │        │ ✓ Compare rates         │             │
│  │ ✓ Dest: Rotterdam       │        │ ✓ Rank by preference    │             │
│  │ ✓ Window: Mar 15-18     │        └─────────────────────────┘             │
│  └─────────────────────────┘                    │                           │
│                                                 ▼                           │
│  PHASE 4: CONFIRMATION              PHASE 3: NEGOTIATION ◄── YOU ARE HERE   │
│  ┌─────────────────────────┐        ┌─────────────────────────┐             │
│  │ ○ Receive booking conf  │        │ ✓ Contact top carrier   │             │
│  │ ○ Verify details        │   ◄──  │ ✓ Discuss terms         │             │
│  │ ○ Share with customer   │        │ ⚠ Rate exceeds budget   │             │
│  │ ○ Archive documentation │        │ ○ Finalize agreement    │             │
│  └─────────────────────────┘        └─────────────────────────┘             │
│                                                                             │
│  CONSTRAINTS                         DECISIONS MADE                          │
│  ┌─────────────────────────┐        ┌─────────────────────────┐             │
│  │ Budget: $2,100/TEU      │        │ • Accepted Mar 16 date  │             │
│  │ Deadline: Mar 25 arrival│        │ • Chose Marina Bay      │             │
│  │ Carrier pref: Marina Bay│        │ • Awaiting rate approval│             │
│  │ Insurance: Required     │        │                         │             │
│  └─────────────────────────┘        └─────────────────────────┘             │
│                                                                             │
│  [View Full Transcript] [Edit Constraints] [Cancel Booking]                 │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Workflow: Shift Scheduling

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  📅 SHIFT SCHEDULING                                     Week of Mar 10    │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  SHIFT GRID                                                                 │
│  ┌───────────┬─────────┬─────────┬─────────┬─────────┬─────────┬─────────┐  │
│  │           │   Mon   │   Tue   │   Wed   │   Thu   │   Fri   │   Sat   │  │
│  ├───────────┼─────────┼─────────┼─────────┼─────────┼─────────┼─────────┤  │
│  │ Morning   │ ✓ Sarah │ ✓ Mike  │ ⚠ OPEN  │ ✓ Sarah │ ✓ Priya │ ✓ Mike  │  │
│  │ 6a-2p     │         │         │ calling │         │         │         │  │
│  ├───────────┼─────────┼─────────┼─────────┼─────────┼─────────┼─────────┤  │
│  │ Afternoon │ ✓ Priya │ ✓ Sarah │ ✓ Mike  │ 🔴 LIVE │ ✓ Sarah │ ⚠ OPEN  │  │
│  │ 2p-10p    │         │         │         │ calling │         │ 2 queued│  │
│  ├───────────┼─────────┼─────────┼─────────┼─────────┼─────────┼─────────┤  │
│  │ Night     │ ✓ Mike  │ ✓ Priya │ ✓ Sarah │ ✓ Mike  │ ⚠ OPEN  │ ✓ Priya │  │
│  │ 10p-6a    │         │         │         │         │ calling │         │  │
│  └───────────┴─────────┴─────────┴─────────┴─────────┴─────────┴─────────┘  │
│                                                                             │
│  AGENT ACTIVITY                                                             │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │ 🤖 Calling: Priya (Thu afternoon) — 2:15 elapsed                     │   │
│  │    "Hi Priya, this is the scheduling system. I'm checking if you     │   │
│  │     can cover Thursday afternoon, 2 PM to 10 PM..."                  │   │
│  │                                                           [Listen →] │   │
│  ├──────────────────────────────────────────────────────────────────────┤   │
│  │ ⏳ Queued: Wed morning (3 candidates), Sat afternoon (2 candidates)  │   │
│  │ ✓ Completed: 15 calls today, 12 confirmed                            │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
│  [Manual Override] [Add Constraint] [View All Candidates]                   │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Intervention Patterns

When humans need to step in:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  🎤 INTERVENTION MODE                                                       │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  You're about to join the call with Marina Bay Shipping.                    │
│                                                                             │
│  CONTEXT SUMMARY:                                                           │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │ • Negotiating 40 TEU shipment Singapore → Rotterdam                  │   │
│  │ • Agent agreed to Mar 16 departure                                   │   │
│  │ • Current offer: $2,400/TEU (budget is $2,100)                       │   │
│  │ • Marina Bay contact: Jennifer (Operations Manager)                  │   │
│  │ • Relationship: Long-term partner, 47 previous bookings              │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
│  SUGGESTED APPROACH:                                                        │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │ "Given our history, you could ask for volume discount or request     │   │
│  │  the rate from our Q4 contract ($2,150/TEU)."                        │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
│  OPTIONS:                                                                   │
│                                                                             │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐             │
│  │ 🎙️ Join Call    │  │ 💬 Send Message │  │ 🤖 Give Agent   │             │
│  │                 │  │  to Agent       │  │   New Instruction│            │
│  │ Take over the   │  │ "Ask for Q4     │  │ "Counter-offer  │             │
│  │ conversation    │  │  contract rate" │  │  at $2,200"     │             │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘             │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 5. Key UI Components

### Component: Agent Avatar

Visual representation of agent state:

```
  ┌─────┐
  │ 🤖  │  IDLE — Gray, static
  └─────┘

  ┌─────┐
  │ 🤖  │  WORKING — Green pulse
  │  ~  │  (sound waves)
  └─────┘

  ┌─────┐
  │ 🤖  │  ON CALL — Green + phone icon
  │ 📞  │
  └─────┘

  ┌─────┐
  │ 🤖  │  WAITING — Yellow, clock
  │ ⏳  │
  └─────┘

  ┌─────┐
  │ 🤖  │  NEEDS HELP — Red pulse, alert
  │ ⚠️  │
  └─────┘
```

### Component: Quick Actions Bar

Always-accessible controls:

```
┌──────────────────────────────────────────────────────────────────┐
│  [🔇 Mute All] [⏸ Pause New] [📊 Stats] [⚙️ Settings] [❓ Help]  │
└──────────────────────────────────────────────────────────────────┘
```

### Component: Notification Badge

```
Subtle (info):       ● 3
Attention (warning): ⚠️ 2
Urgent (action):     🔴 1
```

---

## 6. Accessibility Considerations

1. **Screen reader support** — All agent actions announced
2. **Keyboard navigation** — Full control without mouse
3. **High contrast mode** — For extended monitoring sessions
4. **Audio cues** — Distinct sounds for escalation levels
5. **Reduced motion** — Option to disable animations

---

## 7. Mobile Considerations

For supervisors on the go:

```
┌─────────────────────────┐
│  VOICE OPS        ⚠️ 2  │
├─────────────────────────┤
│                         │
│  📞 47 active           │
│  ✅ 234 completed       │
│                         │
│  ─────────────────────  │
│                         │
│  NEEDS ATTENTION        │
│                         │
│  ┌───────────────────┐  │
│  │ #4521 Over budget │  │
│  │ Approve $2,400?   │  │
│  │                   │  │
│  │ [✓]    [✗]    [↩] │  │
│  └───────────────────┘  │
│                         │
│  ┌───────────────────┐  │
│  │ #4518 Callback    │  │
│  │ Scheduled 3:00 PM │  │
│  │                   │  │
│  │ [Confirm]  [Edit] │  │
│  └───────────────────┘  │
│                         │
└─────────────────────────┘
```

**Key mobile patterns:**
- Exception-first (only show what needs action)
- Large touch targets
- Swipe to approve/reject
- Push notifications for escalations

---

## Next Steps

1. **Validate with users** — Which patterns resonate for shipping ops? Scheduling?
2. **Prototype key flows** — Interactive mockups for testing
3. **Define component library** — Reusable pieces for rapid iteration
4. **Audio/visual design** — Sound design for notifications, voice feedback

---

*「The best interface for oversight is one you barely notice... until you need it.」*

— Luna 🎭
