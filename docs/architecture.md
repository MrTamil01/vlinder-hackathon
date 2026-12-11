# TrustGrid architecture

## Repository inspection

The provided workspace began empty. The requested stack was clarified during implementation; the current target is React JavaScript, Tailwind/shadcn, Vite, Java 21/Spring Boot 3, Python FastAPI/LangGraph, MySQL 8, JPA/Hibernate, Redis, and REST/WebSocket.

## Service boundaries

| Layer | Responsibility |
|---|---|
| React/Vite console | Admin and operator screens; same-origin REST requests; authenticated read-only task WebSocket |
| Spring Boot API | Authentication/session, directory, workflow persistence, Checkpoint, upload boundary, approvals, memory, audit, reports |
| Python FastAPI/LangGraph | Typed research, verification, Shield findings, compliance assessment, structured action proposal; no database or tool credentials |
| MySQL 8 + JPA/Hibernate | Relational source of truth for identities, grants, workflows, tasks, steps, tools, approvals, memory, incidents, and audit events |
| Redis | Spring Session store and durable background queue with leased task claims |
| Sandbox tool | Spring-only synthetic action record, protected by Checkpoint and stable idempotency key |

```mermaid
flowchart LR
  U[Operator] --> UI[React + Vite]
  UI -->|REST + CSRF cookie| API[Spring Boot + Spring Security]
  UI -->|authenticated WebSocket| API
  API -->|JPA| DB[(MySQL 8)]
  API -->|session + task queue + claim lease| R[(Redis)]
  R --> W[Spring background runner]
  W -->|internal key, typed request| G[FastAPI + LangGraph]
  G -->|validated proposal; no tools| W
  W --> CP[Central Checkpoint]
  CP -->|authorized only| T[Local synthetic sandbox]
  T --> DB
  W --> BB[Hash-chained audit + timeline]
  BB --> DB
```

## Workflow protocol

1. Spring validates the authenticated user, request, file extension, MIME type, UTF-8 content, and upload size. It persists a `pending` task and pushes the task ID to Redis.
2. A background runner claims the task with an expiring Redis lease and records `running`.
3. The Spring Orchestrator discovers enabled agent identities using the organization-scoped directory. The Checkpoint records exact resource/action decisions for every protected agent operation.
4. Spring Shield scans the uploaded document and isolates matched instruction-override lines. It stores a hash of the evidence and never elevates document text into system policy.
5. Spring sends a bounded internal request to FastAPI. LangGraph runs Shield, Research, Verification, Compliance, and Action-proposal nodes. The service has no MySQL credentials and no tools.
6. Spring validates the response against the contract and screened source lines. Action Agent output is only a proposal. Checkpoint validates user, org, agent status, resource, action, grant, risk, and matching human approval.
7. Sensitive work persists as `waiting_approval`. Approval is recorded by an administrator before the task is queued again. Rejection ends the task without a tool execution.
8. An allowed tool invocation uses a stable idempotency key. The demo failure scenario records a failed attempt, retries within a fixed bound, and creates at most one sandbox record.
9. Task and agent events publish over a read-only task WebSocket. The durable audit chain supports verification and read-only replay; replay never invokes agents or tools.

Queued tasks can be paused with an atomic `pending -> paused` database transition. The runner uses a matching conditional `pending -> running` transition, so a concurrent claim and pause cannot both win. Failed and paused tasks can be resumed through an audited transition back to the queue.

## Security model

- Spring Security authenticates BCrypt-hashed database users and keeps sessions in Redis. Cookies are HttpOnly, SameSite Strict, and Secure when configured. Mutations require Spring Security CSRF tokens.
- Administrator routes use role checks. Task reads are owner-scoped for analysts; organization administrators can inspect their organization. Memory queries return only organization, matching team, and current-user records unless the caller is an administrator.
- Agent badges are separate IDs. Agent grants are explicit `(organization, agent, resource, action)` rows. New agents receive only a constrained list of grants. There are no shared master credentials.
- Checkpoint is the only call path to the sandbox and defaults to deny. Sensitive operations require a matching approved request.
- Uploads accept UTF-8 `.txt` and `.md` only, with a 2 MiB default cap. Agent response data is schema-checked, bounded, and checked against the submitted evidence.
- Audit stores concise policy/rationale fields, not hidden reasoning. SHA-256 entry hashes link each organization event to its predecessor.
- Prompt-injection rules are a detection layer, not a perfect detector. Untrusted content is isolated, agent privileges are restricted, and outputs are validated before action.

## Data model

Flyway migration `V1__trustgrid_core.sql` creates: `organizations`, `teams`, `user_accounts`, `agents`, `agent_permissions`, `workflows`, `tool_registry`, `tasks`, `workflow_steps`, `tool_executions`, `sandbox_actions`, `approvals`, `security_incidents`, `memory_records`, and `audit_events`. JPA/Hibernate validates the migrated schema at startup. Foreign keys, unique agent grants, unique sandbox idempotency keys, and queue/audit/scope indexes protect core invariants.

## Implementation phases and acceptance evidence

1. **Foundation:** environment example, React/Vite build, Spring app, Python graph app, MySQL migration, Redis configuration, Maven bootstrap wrapper.
2. **Identity and directory:** login/session, role boundaries, seeded organization/team, agent registry and permissions.
3. **Execution:** Redis queue, LangGraph call, task state recovery, streamed timeline.
4. **Governance:** Shield, Checkpoint, approvals, validation, bounded idempotent sandbox.
5. **Accountability:** scoped memory, audit hash verification, safe replay, analytics.
6. **Console and handoff:** required pages, synthetic documents, tests, API/security docs, judge mapping, and demo storyboard.

Acceptance tests must prove normal execution, injection isolation, unauthorized default-deny, approval pause/resume, bounded retry without duplicate sandbox effects, cross-user/team memory filtering, hash-chain tamper detection, and API validation. See the security report for the checks actually run.
