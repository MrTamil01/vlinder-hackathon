# Three-minute demo storyboard

For exact startup commands and the complete console walkthrough, see the [step-by-step demo script](demo-script.md). To run all five cases without manually submitting them, use `agents/.venv/Scripts/python scripts/live-smoke.py`.

| Time | Screen / action | What to say |
|---|---|---|
| 0:00–0:20 | Overview | “TrustGrid governs collaboration across Spring and a separate LangGraph service. This is synthetic demo data; the adapter is deterministic.” |
| 0:20–0:45 | Agent Directory | Open Orchestrator, Shield, Research, Verification, Compliance, and Action; inspect an agent badge and its exact grants. |
| 0:45–1:15 | Workflow Center, normal case | Upload the sample policy, start review, follow live steps, then show evidence references and the local-only sandbox result. |
| 1:15–1:40 | Prompt-injection case | Run the hostile sample; show the isolated lines, Shield incident, and that the policy result did not change. |
| 1:40–2:00 | Unauthorized case | Attempt the synthetic external transfer; show Checkpoint deny and no tool execution row. |
| 2:00–2:25 | Approval case | Start high-risk action, show approval pause, approve it, then show resume and one sandbox action. |
| 2:25–2:45 | Failure case | Show transient tool failure, bounded retry, and stable idempotency result. |
| 2:45–3:00 | Audit / Memory | Verify the hash chain, open read-only replay, then show user/team memory scope boundaries. |
