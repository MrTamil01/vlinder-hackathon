#!/usr/bin/env python3
"""Run all five synthetic TrustGrid scenarios against a local live stack."""

from __future__ import annotations

import argparse
import http.cookiejar
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid


class TrustGridClient:
    def __init__(self, base_url: str, timeout: float):
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout
        self.cookies = http.cookiejar.CookieJar()
        self.opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(self.cookies))
        self.csrf_token = ""

    def request(self, method: str, path: str, *, body: bytes | None = None,
                content_type: str | None = None) -> dict:
        headers = {"Accept": "application/json"}
        if body is not None:
            headers["Content-Type"] = content_type or "application/json"
        if method not in {"GET", "HEAD", "OPTIONS"} and self.csrf_token:
            headers["X-XSRF-TOKEN"] = self.csrf_token
        request = urllib.request.Request(self.base_url + path, data=body, headers=headers, method=method)
        try:
            with self.opener.open(request, timeout=self.timeout) as response:
                raw = response.read()
        except urllib.error.HTTPError as error:
            detail = error.read().decode("utf-8", errors="replace")
            raise RuntimeError(f"{method} {path} returned HTTP {error.code}: {detail}") from error
        if not raw:
            return {}
        return json.loads(raw.decode("utf-8"))

    def login(self, email: str, password: str) -> None:
        csrf = self.request("GET", "/api/auth/csrf")
        self.csrf_token = csrf["token"]
        self.request("POST", "/api/auth/login", body=json.dumps({"email": email, "password": password}).encode())

    def submit(self, scenario: str) -> dict:
        boundary = "----TrustGrid" + uuid.uuid4().hex
        fields = {
            "title": f"Live smoke: {scenario}",
            "request": "Review the policy, verify its evidence, and prepare the synthetic controlled action.",
            "scenario": scenario,
        }
        chunks: list[bytes] = []
        for name, value in fields.items():
            chunks.extend([
                f"--{boundary}\r\n".encode(),
                f'Content-Disposition: form-data; name="{name}"\r\n\r\n'.encode(),
                value.encode(),
                b"\r\n",
            ])
        chunks.append(f"--{boundary}--\r\n".encode())
        body = b"".join(chunks)
        return self.request("POST", "/api/tasks", body=body,
                            content_type=f"multipart/form-data; boundary={boundary}")


def wait_for(client: TrustGridClient, task_id: str, timeout: float) -> dict:
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        task = client.request("GET", "/api/tasks/" + urllib.parse.quote(task_id, safe=""))
        if task.get("status") in {"completed", "waiting_approval", "failed", "paused"}:
            return task
        time.sleep(0.35)
    raise TimeoutError(f"Task {task_id} did not finish within {timeout:.0f}s")


def run_scenario(client: TrustGridClient, scenario: str, timeout: float) -> dict:
    task = client.submit(scenario)
    task_id = task["id"]
    task = wait_for(client, task_id, timeout)
    approval_decision = None
    if scenario == "approval":
        if task.get("status") != "waiting_approval" or not task.get("approvals"):
            raise AssertionError(f"Approval scenario did not pause for a human decision: {task}")
        approval_id = task["approvals"][0]["id"]
        decision = client.request("POST", f"/api/approvals/{urllib.parse.quote(approval_id, safe='')}/decision",
                                  body=json.dumps({"decision": "approved", "note": "Live smoke approval"}).encode())
        approval_decision = decision["approval"]["status"]
        task = wait_for(client, task_id, timeout)

    if task.get("status") != "completed":
        raise AssertionError(f"{scenario} task ended as {task.get('status')}: {task.get('errorMessage')}")
    result = task.get("result") or {}
    action = result.get("action") or {}
    executed = result.get("actionExecuted") is True
    expected_execution = scenario in {"normal", "injection", "approval", "failure"}
    if executed != expected_execution:
        raise AssertionError(f"{scenario}: expected actionExecuted={expected_execution}, got {executed}")
    shield_detected = bool(result.get("shield", {}).get("detected"))
    if (scenario == "injection") != shield_detected:
        raise AssertionError(f"{scenario}: unexpected Shield detected={shield_detected}")
    if scenario == "unauthorized" and action.get("decision") != "denied":
        raise AssertionError(f"Unauthorized action was not denied: {action}")
    if scenario == "approval" and approval_decision != "approved":
        raise AssertionError(f"Approval decision was not recorded: {approval_decision}")

    retry_events = 0
    if scenario == "failure":
        query = urllib.parse.urlencode({"taskId": task_id})
        events = client.request("GET", "/api/audit?" + query).get("items", [])
        retry_events = sum(1 for event in events if event.get("decision") == "retry")
        if retry_events < 1:
            raise AssertionError("Transient failure did not record its retry in the audit chain")

    return {
        "scenario": scenario,
        "taskId": task_id,
        "status": task["status"],
        "actionExecuted": executed,
        "checkpointDecision": action.get("decision"),
        "shieldDetected": shield_detected,
        "approvalDecision": approval_decision,
        "retryAuditEvents": retry_events,
    }


def check_queued_pause(client: TrustGridClient, timeout: float) -> dict:
    task = client.submit("normal")
    task_id = task["id"]
    paused = client.request("POST", f"/api/tasks/{urllib.parse.quote(task_id, safe='')}/pause")
    if paused.get("status") != "paused":
        raise AssertionError(f"Queued workflow did not enter paused state: {paused}")
    resumed = client.request("POST", f"/api/tasks/{urllib.parse.quote(task_id, safe='')}/resume")
    if resumed.get("status") != "pending":
        raise AssertionError(f"Paused workflow did not return to the queue: {resumed}")
    completed = wait_for(client, task_id, timeout)
    if completed.get("status") != "completed" or completed.get("result", {}).get("actionExecuted") is not True:
        raise AssertionError(f"Resumed workflow did not complete: {completed}")
    query = urllib.parse.urlencode({"taskId": task_id})
    events = client.request("GET", "/api/audit?" + query).get("items", [])
    successful_actions = [event for event in events if event.get("eventType") == "tool"
                          and event.get("action") == "invoke" and event.get("resource") == "local-sandbox"
                          and event.get("decision") == "succeeded"]
    if len(successful_actions) != 1:
        raise AssertionError(f"Pause/resume produced {len(successful_actions)} successful sandbox actions; expected exactly one")
    return {"taskId": task_id, "paused": paused["status"], "resumed": resumed["status"],
            "finalStatus": completed["status"], "successfulSandboxActions": len(successful_actions)}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url", default=os.getenv("TRUSTGRID_BASE_URL", "http://127.0.0.1:8080"))
    parser.add_argument("--email", default=os.getenv("TRUSTGRID_ADMIN_EMAIL", "admin@trustgrid.local"))
    parser.add_argument("--password", default=os.getenv("TRUSTGRID_ADMIN_PASSWORD", "TrustGridDemo!2026"))
    parser.add_argument("--timeout", type=float, default=45.0, help="maximum seconds to wait for each workflow")
    args = parser.parse_args()

    client = TrustGridClient(args.base_url, args.timeout)
    health = client.request("GET", "/actuator/health")
    if health.get("status") != "UP":
        raise RuntimeError(f"Spring health check failed: {health}")
    client.login(args.email, args.password)
    root = urllib.request.urlopen(args.base_url.rstrip("/") + "/", timeout=args.timeout)
    if root.status != 200 or "text/html" not in root.headers.get("Content-Type", ""):
        raise RuntimeError("Spring did not serve the built TrustGrid frontend")

    results = [run_scenario(client, scenario, args.timeout)
               for scenario in ("normal", "injection", "unauthorized", "approval", "failure")]
    queue_control = check_queued_pause(client, args.timeout)
    integrity = client.request("GET", "/api/overview").get("auditIntegrity", {})
    if integrity.get("valid") is not True:
        raise AssertionError(f"Audit hash-chain verification failed: {integrity}")
    print(json.dumps({"health": health["status"], "frontend": "served", "scenarios": results,
                      "queueControl": queue_control,
                      "auditIntegrity": integrity}, indent=2))
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as error:  # print a compact actionable failure for local demo runs
        print(f"LIVE SMOKE FAILED: {error}", file=sys.stderr)
        raise SystemExit(1)
