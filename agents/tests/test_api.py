from fastapi.testclient import TestClient

from app.main import SHARED_SECRET, app


client = TestClient(app)
HEADERS = {"X-TrustGrid-Agent-Key": SHARED_SECRET}
PAYLOAD = {
    "taskId": "api-test-1",
    "title": "Synthetic policy review",
    "request": "Check source-backed requirements",
    "document": "Policy ID: OPS-RET-04\nData retention: routine support records are kept 90 days.",
    "scenario": "normal",
}


def test_internal_analysis_requires_the_service_key():
    response = client.post("/internal/workflows/analyze", json=PAYLOAD)
    assert response.status_code == 401


def test_valid_internal_analysis_returns_structured_graph_output():
    response = client.post("/internal/workflows/analyze", headers=HEADERS, json=PAYLOAD)
    assert response.status_code == 200
    result = response.json()
    assert result["taskId"] == "api-test-1"
    assert result["runtime"] == "langgraph_deterministic_demo"
    assert result["actionProposal"]["resource"] == "sandbox-actions"


def test_internal_schema_rejects_unknown_scenarios_and_extra_fields():
    invalid_scenario = {**PAYLOAD, "scenario": "shell"}
    invalid_field = {**PAYLOAD, "toolResult": {"status": "executed"}}
    assert client.post("/internal/workflows/analyze", headers=HEADERS, json=invalid_scenario).status_code == 422
    assert client.post("/internal/workflows/analyze", headers=HEADERS, json=invalid_field).status_code == 422
