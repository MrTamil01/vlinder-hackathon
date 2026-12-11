# Hackathon judging map

| Judging area | TrustGrid feature | Evidence in the app |
|---|---|---|
| System design | Orchestrator discovers named agents; LangGraph runs specialized nodes; Redis queue persists tasks | Agent Directory, task steps, Redis queue, recovery behavior |
| Usefulness | Policy review workflow extracts, verifies, classifies, and prepares a controlled action | Workflow Center report with source lines and policy controls |
| Safety and control | Agent badges, least-privilege grants, central Checkpoint, Shield isolation, approval gate | Security Center, blocked call, approval decision, no sandbox call before approval |
| Proof it works | Persistent task states and tool calls; retry records; audit chain | Task timeline, tool execution history, audit verifier |
| Innovation | Governed LangGraph-to-Spring boundary, scoped memory, tamper-evident log, safe replay | Runtime labels, memory scopes, hash chain, read-only replay |

## Demonstration cases

1. Normal: run policy document review and show agent outputs and persisted sandbox result.
2. Injection: upload `demo-documents/prompt-injection.md`; show the isolated lines, Shield incident, and that the policy result did not change.
3. Unauthorized: run the synthetic transfer proposal; show default-deny Checkpoint and zero tool executions.
4. Approval: create high-risk action; show `waiting_approval`, approve as admin, then show resumed task and exactly one sandbox action.
5. Recovery: run the transient failure scenario; show first failed call, bounded retry, and one idempotent action record.
