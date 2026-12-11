package com.vlinder.trustgrid.dashboard;

import com.vlinder.trustgrid.audit.AuditService;
import com.vlinder.trustgrid.domain.UserAccount;
import com.vlinder.trustgrid.repository.*;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.*;

@Service
public class DashboardService {
    private final AgentRepository agents;
    private final WorkflowTaskRepository tasks;
    private final ApprovalRepository approvals;
    private final SecurityIncidentRepository incidents;
    private final AuditEventRepository auditEvents;
    private final WorkflowStepRepository steps;
    private final AuditService audit;

    public DashboardService(AgentRepository agents, WorkflowTaskRepository tasks, ApprovalRepository approvals,
                            SecurityIncidentRepository incidents, AuditEventRepository auditEvents,
                            WorkflowStepRepository steps, AuditService audit) {
        this.agents = agents; this.tasks = tasks; this.approvals = approvals; this.incidents = incidents;
        this.auditEvents = auditEvents; this.steps = steps; this.audit = audit;
    }

    public Map<String, Object> overview(UserAccount user) {
        String org = user.getOrganizationId();
        long taskCount = tasks.countByOrganizationId(org);
        long totalSteps = tasks.findAllByOrganizationIdOrderByCreatedAtDesc(org).stream().mapToLong(task -> steps.countByTaskId(task.getId())).sum();
        var visibleTasks = "admin".equals(user.getRole()) ? tasks.findTop6ByOrganizationIdOrderByCreatedAtDesc(org)
                : tasks.findAllByOrganizationIdAndUserIdOrderByCreatedAtDesc(org, user.getId()).stream().limit(6).toList();
        List<Map<String, Object>> recent = visibleTasks.stream().map(task -> {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("id", task.getId()); item.put("title", task.getTitle()); item.put("status", task.getStatus());
            item.put("risk", task.getRisk()); item.put("scenario", task.getScenario()); item.put("createdAt", task.getCreatedAt());
            item.put("stepCount", steps.countByTaskId(task.getId())); return item;
        }).toList();
        List<Map<String, Object>> agentHealth = agents.findAllByOrganizationIdOrderByName(org).stream().map(agent ->
                Map.<String, Object>of("id", agent.getId(), "name", agent.getName(), "status", agent.getStatus(), "version", agent.getVersion(), "isDemo", agent.isDemo())).toList();
        Map<String, Object> metrics = new LinkedHashMap<>();
        metrics.put("agents", agents.countByOrganizationIdAndStatus(org, "enabled") + agents.countByOrganizationIdAndStatus(org, "disabled"));
        metrics.put("enabledAgents", agents.countByOrganizationIdAndStatus(org, "enabled"));
        metrics.put("runningWorkflows", tasks.countByOrganizationIdAndStatus(org, "running"));
        metrics.put("pendingApprovals", approvals.countByOrganizationIdAndStatus(org, "pending"));
        metrics.put("securityIncidents", incidents.countByOrganizationId(org));
        metrics.put("blockedActions", auditEvents.countByOrganizationIdAndDecision(org, "deny"));
        metrics.put("completedWorkflows", tasks.countByOrganizationIdAndStatus(org, "completed"));
        metrics.put("totalWorkflows", taskCount);
        metrics.put("agentSteps", totalSteps);
        return Map.of("metrics", metrics, "recentExecutions", recent, "agentHealth", agentHealth,
                "recentSecurityEvents", incidents.findTop100ByOrganizationIdOrderByCreatedAtDesc(org).stream().limit(5).map(incident -> {
                    Map<String, Object> item = new LinkedHashMap<>(); item.put("id", incident.getId()); item.put("category", incident.getCategory());
                    item.put("severity", incident.getSeverity()); item.put("summary", incident.getSummary()); item.put("createdAt", incident.getCreatedAt()); return item;
                }).toList(), "auditIntegrity", audit.verify(org, null));
    }

    public Map<String, Object> security(UserAccount user) {
        String org = user.getOrganizationId();
        List<Map<String, Object>> blocked = audit.list(org, null).stream().filter(event -> "deny".equals(event.get("decision"))).toList();
        return Map.of("incidents", incidents.findTop100ByOrganizationIdOrderByCreatedAtDesc(org).stream().map(value -> {
                    Map<String, Object> item = new LinkedHashMap<>(); item.put("id", value.getId()); item.put("taskId", value.getTaskId());
                    item.put("userId", value.getUserId()); item.put("category", value.getCategory()); item.put("severity", value.getSeverity());
                    item.put("summary", value.getSummary()); item.put("evidenceHash", value.getEvidenceHash());
                    item.put("resolution", value.getResolution()); item.put("createdAt", value.getCreatedAt()); return item;
                }).toList(),
                "blockedCalls", blocked, "denialCount", blocked.size(), "promptInjectionFindings", incidents.countByOrganizationId(org),
                "note", "Shield uses layered pattern checks and restricted execution; it cannot guarantee detection of every malicious instruction.");
    }
}
