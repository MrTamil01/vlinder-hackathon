# TrustGrid API reference

Base URL: `http://localhost:8080/api`. Browser endpoints use the Spring Security session cookie and CSRF token. Fetch `GET /auth/csrf` first; send its token as `X-XSRF-TOKEN` on every mutation. JSON responses use `application/json`; task creation uses `multipart/form-data`.

## Identity

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/health` | Public | API health |
| GET | `/auth/csrf` | Public | Create/read CSRF cookie and token |
| POST | `/auth/login` | Public + CSRF | Sign in with `{ "email", "password" }` |
| GET | `/auth/session` | Authenticated | Return current user identity |
| POST | `/auth/logout` | Authenticated + CSRF | End session |

## Operations

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/overview` | Authenticated | Dashboard metrics and recent runs |
| GET | `/agents` | Authenticated | Organization agent directory |
| GET | `/agents/{id}` | Authenticated | Inspect identity and grants |
| POST | `/agents/register` | Administrator | Register an agent and constrained grants |
| POST | `/agents/{id}/status` | Administrator | Enable/disable agent; body `{ "status": "enabled" }` |
| GET | `/tasks` | Authenticated | List visible tasks |
| POST | `/tasks` | Analyst/Admin | Create background run. Fields: `title`, `request`, `scenario`, optional `.txt`/`.md` file `document` |
| GET | `/tasks/{id}` | Owner/Admin | Task result, steps, approvals |
| POST | `/tasks/{id}/resume` | Owner/Admin | Resume failed or paused task |
| POST | `/tasks/{id}/pause` | Owner/Admin | Pause a queued task before the background runner claims it |
| GET | `/approvals` | Authenticated | Pending/history visible to requester; admins see organization |
| POST | `/approvals/{id}/decision` | Administrator | `{ "decision": "approved|rejected", "note": "..." }` |
| GET | `/security` | Authenticated | Shield incidents and denied calls |
| GET | `/audit?taskId={id}` | Administrator | Execution history |
| GET | `/audit/{taskId}/verify` | Administrator | Verify hash chain |
| GET | `/audit/{taskId}/replay` | Administrator | Read-only event replay data |
| GET | `/memory` | Authenticated | Read only authorized user/team/org scope |
| POST | `/memory` | Authenticated; broader scopes admin | Create an authorized memory record |
| DELETE | `/memory/{id}` | Administrator | Delete memory record |
| GET | `/settings` | Administrator | Users, roles, workflows, tools, security defaults |
| PATCH | `/settings/users/{id}/role` | Administrator | Change `admin`, `analyst`, or `viewer` role |
| PATCH | `/settings/users/{id}/active` | Administrator | Enable/disable user account |

## Scenarios

`scenario` accepts `normal`, `injection`, `unauthorized`, `approval`, or `failure`. If no file is uploaded, a labeled synthetic policy is used. The Python service exposes only `GET /health` publicly; Spring calls `POST /internal/workflows/analyze` with an environment-configured `X-TrustGrid-Agent-Key`. The graph API has no action or database endpoint.

## WebSocket

Connect to `ws://localhost:8080/ws/tasks/{taskId}` using the authenticated session cookie. The socket is read-only and emits `connected`, `task.status`, and `agent.step` JSON events. It rejects tasks outside the caller's organization or owner scope and accepts only `ping` from clients.
