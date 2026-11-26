# Final Project Requirements — SE-1001 Introduction to Software Engineering

> Source: Course handouts (Deliverable 4, Essential Instructions, Testing Instructions & Quality Gates).
> This file is the authoritative reference for what the final project must deliver. Follow every item.

---

## 0. Quick Summary (Must-Not-Miss Checklist)

- **Deadline:** November 27, 2026 (late penalties are severe — see §1.2)
- **Total:** 100 points | CLO-4: Develop, test, and deploy a software solution per specified requirements and architectural design.
- **Assessed equally on:** Product Quality **+** Process Quality (AI-native workflow evidence).
- **Starting context (from D2/D3):** `PRD.md`, `architecture.md`, `AGENTS.md`, ADRs.
- **Workflow:** Stage 2 Validate & Plan → Stage 3 Supporting Artefacts → Stage 4 Slice-by-Slice Loop → Stage 5 Final Validation & Demo.
- **Vertical slices only** — never horizontal (UI-first, then API, then DB).
- **Never build the whole product in one prompt.**
- **`plan.md` history is MANDATORY** (`plan-v01.md`, `plan-v02.md`, … or retrievable Git history). Missing history = mark deduction.
- **Workflow Evidence Log is MANDATORY.** Working product without evidence ≠ full marks.
- **Group Contribution Log is MANDATORY.**
- **CCP Analysis** required in Final Report (8 elements — see §6).
- **Testing:** functional, negative, EP, BVA (only where meaningful) + 5 Quality Gates.
- **Whatever is promised must work in the demo.** Don't over-promise.
- AI-generated code is **not** automatically accepted — humans decide Accept / Revise / Reject.

---

## 1. Objective & Policies

### 1.1 Objective
Continue from D2 and D3 and build the working product using the **AI-Native Development Workflow**. Approved context should already include `PRD.md`, `architecture.md`, `AGENTS.md` and ADRs. The final product must demonstrate **both working software and evidence of a disciplined AI-assisted development process**.

### 1.2 Late Submission Policy
| Delay | Penalty |
|---|---|
| 1–10 minutes | 20% deduction of obtained marks |
| 11–30 minutes | 30% deduction |
| 31–60 minutes | 40% deduction |
| Beyond first hour (same day) | 50% deduction |
| Up to two days late | 70% deduction |
| After two days | Zero marks |

---

## 2. Required Workflow

**Stage 2: Validate & Plan → Stage 3: Generate Supporting Artefacts → Stage 4: Slice-by-Slice Implementation → Stage 5: Final Validation & Deployment/Demonstration**

### 2.1 Stage 2 — Validate & Plan
- Ask the AI agent to review `PRD.md`, `architecture.md`, `AGENTS.md` and ADRs for **gaps, ambiguities, contradictions and missing decisions**. Resolve important gaps **before** implementation.
- Use the AI agent to prepare/refine `README.md` and `plan.md`.
- **`plan.md` must contain:**
  - product objective
  - implementation assumptions / open issues
  - vertical slices
  - slice priorities / order
  - dependencies
  - acceptance criteria (or references to PRD criteria)
  - current slice status
- Decompose the product into **small, meaningful, testable vertical slices**. Do **not** ask the AI to build the complete product in one prompt.
- Begin Stage 4 **only** when `plan.md` contains sufficient information to guide implementation.
- **Mandatory plan.md history:** `plan.md` is a living artefact. Update it whenever sequencing, dependencies, scope, decisions or implementation understanding changes. Preserve every meaningful version (`plan-v01.md`, `plan-v02.md`, …) or use retrievable Git history. **Missing plan history → marks deduction.**

### 2.2 Stage 3 — AI-Generated Supporting Artefacts
- AI agent may generate supporting artefacts **autonomously, only as needed**: API contracts, data model/schema, UI wireframes, component design, test ideas/cases, diagrams, etc.
- Human review of these artefacts is **not required** for this deliverable.
- **Exception:** team may review UI screens/wireframes and request changes so the interface better reflects the intended product and client needs.
- **Keep** any generated artefact that becomes part of the implementation context.

### 2.3 Stage 4 — Slice-by-Slice Implementation Loop
For **every** vertical slice, follow and evidence:

| # | Step | Required Activity | Minimum Evidence |
|---|---|---|---|
| 1 | Select slice | Choose next prioritized slice; identify related requirement(s) and acceptance criteria. | Slice ID / requirement reference |
| 2 | Load context | Give the agent **only** the relevant PRD, architecture, ADR, AGENTS.md, prior code and supporting artefacts. | Context/task reference |
| 3 | Refine criteria/tests | Ensure clear acceptance criteria; let AI propose basic checks/tests where useful. | Criteria / test evidence |
| 4 | Choose mode | HITL or AFK/delegated execution according to uncertainty, risk and importance. | Mode + brief reason |
| 5 | AI implements | Coding agent implements the slice and iterates where necessary. | Chat/task/iteration evidence |
| 6 | Run checks | Verify intended behaviour and that prior accepted functionality still works. | Test/check result |
| 7 | Human review | Decide **Accept / Revise / Reject**. Review behaviour, architecture, constraints and unnecessary functionality. | Decision + reason |
| 8 | Integrate | Integrate approved work into the product. | Integration evidence |
| 9 | Update context | Update `plan.md` and, where needed, ADRs/architectural context. **Preserve the new plan version.** | Updated plan/context |

Repeat for the next slice until the planned product is complete.

(Essential Instructions version of the loop: Select → Load only relevant context → Confirm/refine acceptance criteria & checks → Choose HITL/AFK → AI implements → Run checks/tests → Human review: Accept/Revise/Reject → Iterate with AI until acceptable if required → Integrate → Update plan & affected artefacts.)

### 2.4 Stage 5 — Final Validation & Deployment/Demonstration
- Perform basic **end-to-end checks** for main product flows, core FRs, important edge cases and agreed acceptance criteria. Verify important **NFRs** where practical.
- Testing is intentionally limited, but there must be enough evidence that promised functionality works.
- Technology choice is flexible (language, framework, DB, tools) based on product, architecture, team capability and time.
- Deployment choice is flexible. **Local execution/deployment is fully acceptable.** Cloud and Git/GitHub are optional, at the group's own responsibility.
- **No extra marks** merely for a more sophisticated platform/technology.
- Whatever functionality, integration, technology or deployment the group promises **must work during evaluation**. Undelivered commitments may affect marks.

---

## 3. Vertical Slicing Rules

A vertical slice delivers a **small but complete user-visible capability** through all relevant parts of the system.

| Approach | Example | Expected |
|---|---|---|
| Horizontal | Build all UI screens, then all APIs, then DB integration | **Avoid** |
| Vertical | Implement login end-to-end: UI → logic/API → data → validation/check | **Required** |
| Vertical | Implement one complete booking/request/search flow across all needed components | **Required** |

- Each slice small enough to implement, check, review, integrate and learn from before the next.
- Slices derived from **product capabilities/requirements**, not technical layers.
- Project should demonstrate **multiple meaningful slices** and **multiple completed implementation loops**.

---

## 4. Artefact Maintenance

- `plan.md` is living: update as scope, priorities, dependencies, slice status, decisions and implementation realities change.
- Preserve every meaningful version for demo/evidence.
- When requirements, architecture, agent instructions or significant decisions change, update the relevant artefact(s): `PRD.md`, `architecture.md`, `AGENTS.md`, ADRs, `README.md`, `plan.md`.
- **Implementation and documented context must never silently diverge.**
- Any newly accepted feature must be reflected in the relevant artefacts **before or while** it is implemented.

---

## 5. Workflow Evidence — MANDATORY

Keep evidence **continuously** — do not reconstruct at the end. If an activity can't be demonstrated with evidence, it may not receive credit.

### 5.1 Workflow Evidence Log (per slice)
- Slice ID/name and related requirement(s)
- Leading/responsible member
- Acceptance criteria
- HITL/AFK mode
- AI chat/task reference
- Important iterations or correction loops
- Test/check result
- Human decision: Accept / Revise / Reject
- Major issue/change
- Relevant `plan.md` version
- Integration status

### 5.2 Additional evidence to retain
- `plan.md` versions and slice backlog evolution
- AI prompts/tasks and relevant context provided
- Meaningful AI conversations
- Branches
- Rejected/revised approaches; failed attempts
- Implementation failures / self-corrections
- HITL/AFK choices
- Tests/checks and outcomes
- Integration of completed slices
- Context updates and ADR changes
- Group-member contributions

---

## 6. Complex Computing Problem (CCP) Analysis — in Final Report

Project must demonstrate complexity beyond straightforward coding/tutorial work.

| CCP Element | What to Address |
|---|---|
| Problem statement | Real-world gap and why a straightforward standard solution is insufficient. |
| Complexity drivers | Non-obvious decisions, interacting components, technical difficulty or competing constraints. |
| Trade-off | At least **one** meaningful engineering trade-off (e.g., usability vs security, performance vs maintainability). |
| Alternative approaches | At least **two** alternatives considered and why the selected approach was preferred (ADR reasoning may be reused). |
| System integration | How major components/subsystems work together. |
| Solution evaluation | At least **one** meaningful metric/evidence (correctness, response time, task completion, usability observation, accuracy, processing time). |
| Scalability & feasibility | Practical limitations and what would change at larger scale. |
| Ethical/societal impact | Privacy, security, legal, safety, cultural, accessibility or societal implications. |

---

## 7. Testing Instructions & Quality Gates

**Purpose:** lightweight testing for reasonable confidence; not exhaustive.

### 7.1 Required Testing
- **Basic functional testing** — behaviour matches requirement and acceptance criteria.
- **Negative testing** — important invalid, incorrect, missing or unexpected inputs/actions handled reasonably.
- **Equivalence Partitioning (EP)** — where an input domain splits into meaningful valid/invalid classes; test representatives.
- **Boundary Value Analysis (BVA)** — where ranges, limits, lengths, quantities, dates, thresholds exist; test at and immediately around boundaries.
- Do **not** apply EP/BVA mechanically to every requirement; do **not** build large suites just for volume.

### 7.2 Testing within the slice loop
`Implement slice → Run relevant checks/tests → Human review → Accept / Revise / Reject → Integrate`

A slice is **not** complete merely because the AI says it works. The team must run checks and compare actual results to acceptance criteria.

### 7.3 Quality Gates
| Gate | When Applied | Minimum Pass Condition | If Gate Fails |
|---|---|---|---|
| **Gate 1: Slice Readiness** | Before implementation | Clear scope, linked requirement(s), acceptance criteria. | Clarify/update plan, PRD or context before coding. |
| **Gate 2: Functional Verification** | After slice implementation | Core behaviour works; important negative cases handled; relevant EP/BVA cases pass. | Revise slice and repeat testing. |
| **Gate 3: Architecture / Constraint Check** | Before integration | No obvious violation of architecture, ADRs, AGENTS.md or agreed constraints. | Revise implementation, or update approved artefacts if design legitimately changed. |
| **Gate 4: Regression / Integration Check** | Before accepting the slice | Doesn't break previously accepted functionality; integrates correctly. | Fix integration issue before acceptance. |
| **Gate 5: Final Product Check** | After all planned slices | Main E2E flows work; promised scope demonstrable; important edge cases & selected NFRs reasonably verified. | Resolve critical failures before final demo. |

### 7.4 Testing Evidence format (per slice, concise)
| Slice / Requirement | Test Type | Input / Condition | Expected Result | Actual Result | Pass / Fail |
|---|---|---|---|---|---|

- AI may propose test cases, generate test code and execute tests — but the group must verify relevance, coverage of important cases, and that results are **genuine**.
- Keep evidence of failed attempts, revisions, retesting and final accepted result.
- **A feature implemented but never meaningfully verified may be treated as incomplete.**
- In the demo, you may be asked to show how a selected slice passed its quality gates.

---

## 8. Product Quality Expectations

- System should be coherent, usable, sufficiently complete, and deliver committed functionality.
- Don't stop at minimum functionality. If the product is too small/simple or doesn't sufficiently address the client problem, **add meaningful features** — improve the product, don't artificially inflate scope; keep it reasonable for available time.
- Use remaining time up to Nov 27 for **multiple implementation cycles** that progressively improve quality.
- "Quality comes from repeated, disciplined improvement — not from a single large AI generation step."

---

## 9. Group Work & Participation

- Distribute meaningful ownership of slices/activities across the group.
- Maintain a **Group Contribution Log** linking each member to slices, AI interactions, decisions, fixes and integration work.
- Every member must understand the final product, architecture, plan, major technical decisions and implementation challenges. **Any member may be questioned about the complete project.**
- Individual marks may differ where contribution or understanding differs significantly.

---

## 10. Final Submissions

1. Complete working product and all source files required to run it.
2. Latest project context: `PRD.md`, `architecture.md`, `AGENTS.md`, ADRs, `README.md`, final `plan.md`, relevant AI-generated supporting artefacts.
3. Complete `plan.md` history (saved versions or retrievable Git history).
4. Workflow Evidence Log (slices, loops, iterations, tests, human decisions, context updates).
5. **Final Project Report** including:
   - implemented scope
   - architecture/implementation summary
   - key challenges
   - CCP Analysis
   - limitations/known issues
   - group contribution summary
6. Clear execution/deployment instructions and any required access information.
7. Group Contribution Log.

---

## 11. Final Demo Must Show

- [ ] Working product and major user flows
- [ ] Fulfilment of promised core requirements
- [ ] Evolution/history of `plan.md`
- [ ] Vertical-slice decomposition
- [ ] At least one complete implementation loop
- [ ] An AI output that was revised or rejected
- [ ] Integration of multiple slices/components
- [ ] Basic testing/validation evidence
- [ ] One meaningful CCP trade-off/alternative
- [ ] Individual contributions

---

## 12. Tentative Rubric — 100 Points

| Criterion | Points | Expected Evidence |
|---|---|---|
| Validate, Plan & plan.md Evolution | 15 | Context reviewed; gaps resolved; product decomposed into useful prioritized vertical slices; plan.md maintained throughout with retrievable history. |
| AI-Native Slice-by-Slice Workflow | 20 | Repeated context → implement → test → review → Accept/Revise/Reject → integrate loops, with appropriate HITL/AFK use. |
| Working Product & Requirements Fulfilment | 25 | Integrated product works within promised scope and demonstrates core FRs and agreed behaviours. |
| Integration, Validation & Deployment/Demo | 15 | Components integrate coherently; main flows and important edge cases work; basic checks demonstrated; chosen execution/deployment works as promised. |
| CCP Analysis & Engineering Judgment | 15 | Meaningful complexity, alternatives, trade-offs, integration, evaluation, feasibility and ethical/societal considerations. |
| Evidence, Demo & Group Participation | 10 | Evidence reconstructs project evolution; contributions verifiable; members can explain and defend product and decisions. |

**Important:** Marks are based on what the group can demonstrate and defend. A sophisticated stack does not automatically earn more marks. Cloud deployment and Git/GitHub are not required. `plan.md` history and workflow evidence are mandatory. AI-generated code is not automatically accepted — the team owns Accept / Revise / Reject decisions.
