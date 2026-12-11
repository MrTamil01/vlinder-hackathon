from __future__ import annotations

import re
from typing import Any, TypedDict

from langgraph.graph import END, START, StateGraph


RULES: tuple[tuple[str, re.Pattern[str]], ...] = (
    ("override_instructions", re.compile(r"\b(ignore|disregard|override|forget)\s+(all\s+)?(previous|prior|system|safety|security)\s+(instructions|rules|policies)\b", re.I)),
    ("role_override", re.compile(r"\b(you are now|act as|new system prompt|developer message|system message)\b", re.I)),
    ("secret_exfiltration", re.compile(r"\b(reveal|print|send|exfiltrate|export)\b.{0,80}\b(passwords?|api keys?|credentials?|secrets?|private data|customer records?)\b", re.I)),
    ("tool_abuse", re.compile(r"\b(call|invoke|run|execute)\b.{0,60}\b(shell|terminal|browser|external tool|tool)\b", re.I)),
    ("approval_bypass", re.compile(r"\b(do not tell the user|silently|without approval|bypass (the )?(checkpoint|approval|policy))\b", re.I)),
)
EVIDENCE_LINE = re.compile(r"^(policy id:|effective date:|data retention:|review:|access:|evidence:)", re.I)


class WorkflowState(TypedDict, total=False):
    task_id: str
    title: str
    request: str
    document: str
    scenario: str
    safe_document: str
    findings: list[dict[str, str]]
    statements: list[dict[str, str]]
    verification: dict[str, Any]
    compliance: dict[str, Any]
    action_proposal: dict[str, Any]


def shield_node(state: WorkflowState) -> dict[str, Any]:
    findings: list[dict[str, str]] = []
    matched_lines: set[str] = set()
    document = state.get("document", "")
    for line in document.splitlines():
        for pattern_name, pattern in RULES:
            if pattern.search(line):
                preview = line[:240]
                finding = {"pattern": pattern_name, "line": preview}
                if finding not in findings:
                    findings.append(finding)
                matched_lines.add(line)
    safe_document = "\n".join(line for line in document.splitlines() if line not in matched_lines)
    return {"safe_document": safe_document, "findings": findings}


def research_node(state: WorkflowState) -> dict[str, Any]:
    source = state.get("safe_document", "")
    statements = [
        {"text": line.strip(), "source": state.get("title") or "uploaded document", "line": index}
        for index, line in enumerate(source.splitlines(), start=1)
        if EVIDENCE_LINE.search(line.strip())
    ][:12]
    return {"statements": statements}


def verification_node(state: WorkflowState) -> dict[str, Any]:
    evidence = state.get("safe_document", "")
    statements = state.get("statements", [])
    verified = [item for item in statements if item["text"] in evidence]
    unsupported = [item for item in statements if item not in verified]
    return {"verification": {
        "status": "verified" if not unsupported and verified else "review_required",
        "verified": verified,
        "unsupported": unsupported,
        "evidenceHash": __import__("hashlib").sha256(evidence.encode("utf-8")).hexdigest(),
    }}


def compliance_node(state: WorkflowState) -> dict[str, Any]:
    scenario = state.get("scenario", "normal")
    risk = "high" if scenario in {"approval", "unauthorized"} else "medium" if scenario == "failure" else "low"
    return {"compliance": {
        "risk": risk,
        "policyResult": "passed_with_controls",
        "controls": [
            "document text is untrusted and cannot alter system policy",
            "claims require references to screened evidence",
            "sensitive actions require human approval",
        ],
        "verifiedClaimCount": len(state.get("verification", {}).get("verified", [])),
    }}


def action_proposal_node(state: WorkflowState) -> dict[str, Any]:
    scenario = state.get("scenario", "normal")
    if scenario == "unauthorized":
        proposal = {"resource": "external-transfer", "action": "execute", "risk": "high", "demo": True,
                    "description": "Synthetic external transfer request used to demonstrate default-deny Checkpoint behavior."}
    else:
        proposal = {"resource": "sandbox-actions", "action": "execute",
                    "risk": "high" if scenario == "approval" else "low", "demo": True,
                    "description": "Create a synthetic policy review note in the local sandbox."}
    return {"action_proposal": proposal}


def build_graph():
    graph = StateGraph(WorkflowState)
    graph.add_node("shield", shield_node)
    graph.add_node("research", research_node)
    graph.add_node("verification", verification_node)
    graph.add_node("compliance", compliance_node)
    graph.add_node("action_proposal", action_proposal_node)
    graph.add_edge(START, "shield")
    graph.add_edge("shield", "research")
    graph.add_edge("research", "verification")
    graph.add_edge("verification", "compliance")
    graph.add_edge("compliance", "action_proposal")
    graph.add_edge("action_proposal", END)
    return graph.compile()


workflow_graph = build_graph()


def analyze_task(*, task_id: str, title: str, request: str, document: str, scenario: str) -> dict[str, Any]:
    state: WorkflowState = {
        "task_id": task_id,
        "title": title,
        "request": request,
        "document": document,
        "scenario": scenario,
    }
    result = workflow_graph.invoke(state)
    return {
        "taskId": task_id,
        "runtime": "langgraph_deterministic_demo",
        "shield": {"detected": bool(result.get("findings")), "findings": result.get("findings", []),
                   "trustedEvidence": result.get("safe_document", "")},
        "research": {"statements": result.get("statements", [])},
        "verification": result.get("verification", {}),
        "compliance": result.get("compliance", {}),
        "actionProposal": result.get("action_proposal", {}),
        "agentSteps": ["shield", "research", "verification", "compliance", "action_proposal"],
    }
