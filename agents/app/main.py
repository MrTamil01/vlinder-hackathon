from __future__ import annotations

import hmac
import os
from typing import Annotated

from fastapi import Depends, FastAPI, Header, HTTPException, status
from pydantic import BaseModel, ConfigDict, Field

from .graph import analyze_task

SHARED_SECRET = os.getenv("TRUSTGRID_AGENT_SHARED_SECRET", "local-demo-agent-secret-change-me")
app = FastAPI(title="TrustGrid Agent Runtime", version="1.0.0", docs_url=None, redoc_url=None)


def to_camel(value: str) -> str:
    first, *rest = value.split("_")
    return first + "".join(part.title() for part in rest)


class AnalyzeRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", alias_generator=to_camel, populate_by_name=True)
    task_id: str = Field(min_length=1, max_length=64)
    title: str = Field(min_length=1, max_length=220)
    request: str = Field(min_length=1, max_length=4000)
    document: str = Field(min_length=1, max_length=1_500_000)
    scenario: str = Field(pattern="^(normal|injection|unauthorized|approval|failure)$")


def require_service_key(value: Annotated[str | None, Header(alias="X-TrustGrid-Agent-Key")] = None) -> None:
    if not value or not hmac.compare_digest(value, SHARED_SECRET):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Internal service authentication failed.")


@app.get("/health")
def health():
    return {"status": "ok", "runtime": "langgraph_deterministic_demo"}


@app.post("/internal/workflows/analyze", dependencies=[Depends(require_service_key)])
def analyze(body: AnalyzeRequest):
    return analyze_task(task_id=body.task_id, title=body.title, request=body.request,
                        document=body.document, scenario=body.scenario)
