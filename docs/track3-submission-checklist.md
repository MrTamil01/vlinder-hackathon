# Track 3 submission checklist

| Problem statement item | Status | Evidence or remaining action |
|---|---|---|
| Agent directory and reusable identities | Implemented | Agent Directory, organization/team metadata, versions, capabilities, status, and permission grants. |
| Background runner and pause/resume | Implemented | Redis queue, approval pause/resume, and atomic queued-task pause/resume. |
| Persistent user/team scoped memory | Implemented | MySQL memory records and access-scope tests. |
| Agent badges and least privilege | Implemented | Distinct agent IDs and explicit resource/action grants. |
| Central Checkpoint | Implemented | Authorization decisions before protected agent data access and sandbox tools; high-risk approval gate. |
| Shield | Implemented for current integrations | Uploaded documents are scanned and isolated; local synthetic tool results are schema-validated. There is no webpage-fetch or external-tool connector. |
| Black Box Recorder | Implemented | Hash-chained events, concise rationales, verifier, timeline, and read-only replay. |
| Sensitive-data/access demonstration | Implemented with synthetic data | Cross-user/team access tests and realistic synthetic policy documents; no real personal data used. |
| Automated proof | Verified | 11 Java tests, 6 Python tests, production build, five live workflows, queued pause/resume, and a valid 2,690-event organization chain in the recording run. |
| Short architecture/safety/evidence write-up | Prepared | [`SUBMISSION.md`](../SUBMISSION.md). |
| Third-party credits | Prepared | [`THIRD_PARTY_CREDITS.md`](../THIRD_PARTY_CREDITS.md); check exact transitive notices before redistribution. |
| Source repository with commit history | Created as a current snapshot | This workspace originally had no Git repository. The new history records the present snapshot; it does not reconstruct earlier commits or prove prior authorship. |
| Three-minute demo video | Ready | [57-second MP4](../submission/trustgrid-track3-demo.mp4) captures nine authenticated live app views after the five-scenario smoke run. |
| Live presentation to judges | Team action | Use [`demo-script.md`](demo-script.md); the presentation itself must be delivered by the team. |

The graph adapter is deterministic and the sandbox is local-only. Both are labeled in the UI, documentation, and demo script.
