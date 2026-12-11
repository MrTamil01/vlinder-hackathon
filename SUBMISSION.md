# TrustGrid — Track 3: Control Tower

## Problem

Organizations need agent teams to do useful work without giving every agent broad access to company data and tools. A result is not trustworthy if users cannot see which agents acted, why an action was allowed, whether a person approved it, or what happened after a failure.

## Solution

TrustGrid is a governed policy-review workflow. An Orchestrator discovers organization agents and queues work in the background. Shield scans untrusted policy text; Research extracts source-linked claims; Verification checks those claims against screened text; Compliance classifies risk; Action prepares a typed proposal. Spring Checkpoint authorizes the proposal before the only available tool, a local synthetic sandbox, can run.

High-risk work waits for an administrator decision. Queued work can be paused and resumed. User, team, and organization memory is stored with scope ownership. A hash-chained Black Box log records agent steps, decisions, tool attempts, errors, policy references, and concise rationales. Administrators can verify the chain and replay events in read-only mode.

## Architecture

- React JavaScript, Vite, Tailwind CSS, and shadcn-style components provide the operations console.
- Java 21-targeted Spring Boot 3 and Spring Security handle authentication, authorization, persistence, Checkpoint, uploads, approvals, reports, and WebSocket events.
- Spring Data JPA/Hibernate persists application state in MySQL 8; Redis stores sessions and the background task queue.
- Python FastAPI and LangGraph provide a typed, separate agent graph. It has no database or tool credentials and returns structured proposals only.
- The tool adapter records synthetic actions in MySQL. It does not contact an external system.

## Safety and privacy

The demo uses synthetic Northstar policy text and seeded demo accounts. Passwords are BCrypt-hashed. Session mutations require CSRF tokens. Task reads are owner-scoped for non-admins; memory retrieval is limited by user, team, and organization. Each agent has a distinct identity and explicit grants. Checkpoint defaults to deny, and high-risk actions require a recorded human decision. Uploaded documents are untrusted, size/type checked, scanned, and kept separate from system policy. Tool results are schema-validated before being recorded. Audit rationales explain decisions without storing hidden chain-of-thought.

The graph is deliberately deterministic so the demo works without a paid model or API key. This provides reproducible governance evidence; it is not a claim of model-level reasoning. Shield patterns are a defense layer and cannot guarantee detection of every malicious instruction. See the [security report](docs/security-report.md) for limits and detailed results.

## Evidence

- Java: 11 tests passed (6 workflow tests and 5 security/API tests).
- Python: 6 graph/API tests passed.
- Frontend: Vite production build passed and is served by Spring.
- Live smoke: all five scenarios completed against Spring, MySQL 8.0.42, Redis, and FastAPI. Injection was detected, an ungranted action was denied, approval paused and resumed work, and a transient failure was retried. A queued pause/resume run completed with exactly one sandbox action. The latest recording run verified the hash chain across 2,690 organization events; the selected task contained 27 events.
- Demo video: [57-second MP4](submission/trustgrid-track3-demo.mp4), captured from the running local application after a fresh live smoke run.

See the [security report](docs/security-report.md) for task IDs and the [demo script](docs/demo-script.md) for the judge walkthrough.

## Track 3 fit

TrustGrid demonstrates agent discovery and management, background execution, persistent scoped memory, per-agent permissions, a centralized decision point, prompt-injection handling, human approval, bounded retry, idempotent local actions, and a replayable audit trail. The [judging map](docs/judging-map.md) maps these capabilities to the criteria.

## Submission notes

The source snapshot and its Git history are created in this workspace as part of the current handoff; they do not reconstruct a prior commit history. A live presentation to judges must still be delivered by the team.
