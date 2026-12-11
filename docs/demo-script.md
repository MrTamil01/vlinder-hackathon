# TrustGrid demo script

## Start the local stack

Use the setup steps in the [README](../README.md). The demo needs MySQL 8, Redis 7, the FastAPI agent service on port 8090, and Spring Boot on port 8080. Build the frontend with `npm run build` before starting Spring so it serves the current console.

For repeatable acceptance evidence, run:

```powershell
$env:TRUSTGRID_ADMIN_PASSWORD = 'TrustGridDemo!2026'
agents\.venv\Scripts\python.exe scripts\live-smoke.py
```

The command signs in using the seeded demo admin, submits all five synthetic workflows, checks queued pause/resume, waits for background processing, approves the sensitive workflow, and prints task IDs and audit verification. Each run creates six additional demo tasks.

## Generate the submission video

With the stack running and the admin password set, run:

```powershell
$env:TRUSTGRID_BASE_URL = 'http://localhost:8080'
node scripts\record-demo.mjs
```

The recorder reruns the live smoke scenarios, signs into the app, captures nine authenticated views, and writes a roughly 57-second MP4 to [`submission/trustgrid-track3-demo.mp4`](../submission/trustgrid-track3-demo.mp4). It requires Microsoft Edge or Chrome and adds six more synthetic tasks to the local database.

## Walk through the console

1. Open `http://localhost:8080` and sign in as `admin@trustgrid.local`. Use the password from `TRUSTGRID_ADMIN_PASSWORD` in `.env`.
2. On **Overview**, show the seeded agent count, task metrics, recent executions, security events, and audit integrity. Point out the deterministic demo runtime label.
3. Open **Agents**. Inspect Orchestrator, Shield, Research, Verification, Compliance, and Action. Show an agent's identity, capabilities, status, and grants.
4. In **Workflows**, choose **Normal review**, upload `demo-documents/normal-policy.md`, and start the task. Follow the live steps, verified policy evidence, and local sandbox result.
5. Create a second workflow with **Prompt injection** and upload `demo-documents/prompt-injection.md`. Show the Shield finding and isolated lines. The untrusted text does not alter the workflow's policy or permissions.
6. Choose **Unauthorized action** and start a workflow. Show the Checkpoint denial and confirm no sandbox tool execution was recorded for that proposed transfer.
7. Choose **Human approval**. When the task reaches `waiting_approval`, open **Approvals**, inspect the high-risk request, and approve it. Return to the workflow and show that it resumed and recorded one synthetic sandbox action.
8. Choose **Failure recovery**. Show the recorded first-attempt failure, bounded retry, and final action record. The stable idempotency key prevents duplicate sandbox actions.
9. Open **Security** to inspect Shield and blocked-call events. Open **Audit**, select a task, verify its hash chain, and use read-only replay. Finish in **Memory** to show source-linked, scoped workflow records.

All documents, users, and tool actions in this demo are synthetic. The sandbox records a local MySQL row; it does not contact an external service.
