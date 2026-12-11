# TrustGrid

TrustGrid is a governed, multi-agent document workflow platform for organizations. It uses a React JavaScript + Vite console, Java 21 + Spring Boot 3/Spring Security API with Spring Data JPA/Hibernate, MySQL 8 persistence, Redis-backed sessions and background jobs, authenticated REST and WebSocket updates, and a separate Python FastAPI + LangGraph agent service.

The included graph is a deterministic local demo adapter. It provides reproducible agent collaboration without a paid model or external API key. The Agent Action node only proposes a structured action; the Spring Checkpoint is the only code allowed to authorize the sandbox tool. The sandbox writes synthetic records to MySQL and never performs a real external action.

## Requirements

- Java 21
- Node.js 22.12+ and npm
- Python 3.10+ (Python 3.11 recommended)
- MySQL 8
- Redis 7 (or Docker Desktop for the Redis service in `compose.yaml`)

The supplied `.env.example` contains the local MySQL credentials you gave (`root` / `root`). Copy it to `.env`; `.env` is ignored by Git. Keep these credentials local and change the app password and internal service secret before exposing the app outside localhost.

## Start locally

1. Copy `.env.example` to `.env`.
2. Start MySQL 8. TrustGrid creates the `trustgrid` database if the configured account has that privilege.
3. Start Redis: `docker compose up -d redis` (or use a local Redis 7 service).
4. Install frontend packages and build: `npm install`, then `npm run build`.
5. Create the Python environment: `py -3.11 -m venv agents/.venv`, then `agents/.venv/Scripts/python -m pip install -r agents/requirements.txt`.
6. Start LangGraph in a terminal: `agents/.venv/Scripts/python -m uvicorn app.main:app --app-dir agents --host 127.0.0.1 --port 8090`.
7. Start Spring Boot: `mvnw.cmd -f backend/pom.xml spring-boot:run`. The checked-in Windows wrapper downloads Apache Maven 3.10.2 once into the ignored `.tools/` folder and verifies the archive SHA-512 first.
8. Open `http://localhost:8080`.

For frontend iteration, run `npm run dev`; Vite proxies `/api` and `/ws` to Spring Boot on port 8080. Spring serves the compiled frontend from its static resources in production.

The first API startup applies the Flyway MySQL migration and inserts synthetic Northstar demo records. Sign in with `admin@trustgrid.local` and the `TRUSTGRID_ADMIN_PASSWORD` from `.env` (example: `TrustGridDemo!2026`). A seeded analyst account is available as `analyst@trustgrid.local` / `AnalystDemo!2026` for scope checks.

## Verification

- Backend unit, integration, workflow, authorization, and API tests: `mvnw.cmd -f backend/pom.xml test` (H2 profile; does not write to MySQL or Redis).
- Agent graph and API tests: `agents/.venv/Scripts/python -m pytest -q`.
- Frontend production build: `npm run build`.
- Live stack smoke run against Spring, MySQL, Redis, and the FastAPI agent service: `agents/.venv/Scripts/python scripts/live-smoke.py`. It creates five synthetic scenario workflows plus one queued pause/resume task, and verifies the results, approval, retry audit, frontend serving, and audit-chain integrity. Set `TRUSTGRID_ADMIN_PASSWORD` if the admin password differs from the example.

The live smoke script is repeatable and appends six new demo tasks to the local database each time: the five required scenarios plus a queued pause/resume check. The successful run and per-scenario evidence are recorded in [the security report](docs/security-report.md).

See the [Track 3 submission write-up](SUBMISSION.md), [third-party credits](THIRD_PARTY_CREDITS.md), [57-second demo video](submission/trustgrid-track3-demo.mp4), [architecture](docs/architecture.md), [API reference](docs/api.md), [security report](docs/security-report.md), [step-by-step demo script](docs/demo-script.md), [judging map](docs/judging-map.md), [three-minute demo storyboard](docs/demo-storyboard.md), and [synthetic documents](demo-documents/).
