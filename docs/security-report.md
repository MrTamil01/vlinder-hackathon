# TrustGrid security report

## Implemented controls

- Spring Security database authentication with BCrypt password hashing, HTTP session fixation protection, Redis-backed sessions, HttpOnly/SameSite cookies, CSRF protection, role-based endpoints, and bounded login/workflow creation attempts.
- MySQL organization ownership and backend queries scoped by organization, user, and team. Analysts cannot read another user's task or personal memory by changing an ID.
- Agent-specific badges and explicit resource/action grants. The Checkpoint audits allow, approval-required, and deny results. Unregistered `external-transfer:execute` has no grant and never reaches the sandbox adapter.
- Upload allowlist `.txt`/`.md`, MIME/UTF-8 validation, 2 MiB default maximum, Shield pattern scan, isolation, incident evidence hash, and output validation.
- Separate FastAPI service authenticated by an environment-held shared key; it receives one bounded task payload and cannot access the database or perform tools.
- Approval required for high-risk action; only administrator decides. Approved task resumes from stored agent output. Rejection completes without executing the action.
- Stable action idempotency key, unique database constraint, bounded tool retries, and audit history of the failed and successful attempts.
- Hash-chained append-only application audit API with verification and read-only replay. No endpoint updates or deletes audit rows.

## Known limitations

- The local LangGraph adapter is deterministic and does not claim model-level understanding. Prompt-injection rules are incomplete by nature; layered isolation, least privilege, Checkpoint, and output validation remain necessary.
- MySQL audit hash chaining detects accidental or direct row changes but is not a hardware-backed signature. A database administrator able to rewrite the entire chain can forge it; production deployments should export the chain to an independently controlled append-only store.
- Redis queue leases and Spring Session Redis are intended for the single-node hackathon demo. Production multi-instance operations should add a managed queue/stream consumer group, metrics, and an independent recovery worker.
- The supplied local `root`/`root` MySQL example and demo passwords are development-only. Use a dedicated DB user and rotated secrets in any shared environment.
- This hackathon build targets Spring Boot 3.5.16 to match the requested Boot 3 stack. Revisit the framework version before maintaining a long-lived deployment.

## Test evidence

The following checks were run against this checkout:

| Check | Result |
|---|---|
| `mvnw.cmd -q -o -f backend/pom.xml clean test` | 11 Java tests passed: 6 workflow acceptance tests and 5 security/API acceptance tests; 0 failures, 0 errors. The automated suite uses isolated H2 and test session storage. |
| `agents/.venv/Scripts/python.exe -m pytest -q` | 6 Python graph/API tests passed. |
| `npm run build` | Vite production build passed; the built console was copied into Spring's static resources. |
| `agents/.venv/Scripts/python.exe scripts/live-smoke.py` | Passed against the running Spring API, MySQL 8.0.42, Redis queue/session service, and authenticated FastAPI/LangGraph service. Spring health was `UP` and the compiled frontend was served successfully. |

### Live workflow evidence

The live smoke script submitted five synthetic scenario tasks plus one queued pause/resume task, waited for real background execution, and checked results through the authenticated REST API.

| Scenario | Task ID | Observed result |
|---|---|---|
| Normal | `4941d371-ea4d-41ff-844a-36d33a941922` | Completed; sandbox action allowed and recorded. |
| Prompt injection | `48d3ed29-8918-411c-a3ab-10e38f241e8f` | Completed; Shield detected and isolated the injected instructions. |
| Unauthorized action | `5592bf0f-4594-4857-a390-e9d820ce514d` | Completed; Checkpoint denied the ungranted transfer, `actionExecuted=false`. |
| Human approval | `14a54499-e69e-43dc-8910-d0cc109c02ed` | Paused for approval; admin decision persisted, then the workflow resumed and completed. |
| Transient failure | `61fc9ae5-46b7-46f8-b843-4b53de2322a8` | First sandbox attempt failed synthetically; retry was recorded and the action completed. |
| Queued pause/resume | `96d2f2e2-7abc-4459-9e07-153897fbe664` | Atomic transition to `paused`, resumed to `pending`, then completed with exactly one successful sandbox action. |

At the end of that run, the audit verifier checked 464 events and returned `valid=true`. Flyway validated the MySQL migration, Hibernate schema validation passed against MySQL 8.0.42, and the smoke run confirmed the Spring-served frontend. The same command can be rerun with `TRUSTGRID_BASE_URL`, `TRUSTGRID_ADMIN_EMAIL`, and `TRUSTGRID_ADMIN_PASSWORD` set for a different local configuration.

The environment provided Java 23.0.1, so the Spring application was run on that JVM while Maven compiled with `maven.compiler.release=21`. The supported build target remains Java 21. These results verify the demo's stated controls and behavior; they are not a full third-party security audit.
