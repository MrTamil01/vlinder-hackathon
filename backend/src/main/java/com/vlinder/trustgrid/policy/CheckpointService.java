package com.vlinder.trustgrid.policy;

import com.vlinder.trustgrid.audit.AuditService;
import com.vlinder.trustgrid.domain.Agent;
import com.vlinder.trustgrid.domain.Approval;
import com.vlinder.trustgrid.domain.UserAccount;
import com.vlinder.trustgrid.repository.AgentPermissionRepository;
import com.vlinder.trustgrid.repository.AgentRepository;
import com.vlinder.trustgrid.repository.ApprovalRepository;
import com.vlinder.trustgrid.repository.ToolRegistryRepository;
import org.springframework.stereotype.Service;

import java.util.Map;

@Service
public class CheckpointService {
    private final AgentRepository agents;
    private final AgentPermissionRepository grants;
    private final ApprovalRepository approvals;
    private final ToolRegistryRepository tools;
    private final AuditService audit;

    public CheckpointService(AgentRepository agents, AgentPermissionRepository grants, ApprovalRepository approvals,
                             ToolRegistryRepository tools, AuditService audit) {
        this.agents = agents; this.grants = grants; this.approvals = approvals; this.tools = tools; this.audit = audit;
    }

    public Decision authorize(UserAccount user, String agentId, String taskId, String resource, String action,
                              String risk, String approvalId, Object input) {
        String result = "deny", policy = "POL-DEFAULT-DENY", reason = "No matching permission grant was found.";
        Agent agent = agents.findByIdAndOrganizationId(agentId, user.getOrganizationId()).orElse(null);
        boolean roleAllowed = "admin".equals(user.getRole()) || "analyst".equals(user.getRole());
        var grant = agent == null ? null : grants.findByOrganizationIdAndAgentIdAndResourceAndAction(user.getOrganizationId(), agentId, resource, action).orElse(null);
        if (!user.isActive() || !roleAllowed) reason = "User identity is inactive or lacks workflow execution privileges.";
        else if (agent == null || !"enabled".equals(agent.getStatus())) reason = "Agent identity is absent, disabled, or outside the user's organization.";
        else if ("sandbox-actions".equals(resource) && "execute".equals(action)
                && tools.findByIdAndOrganizationIdAndEnabledTrue("tool-sandbox-action", user.getOrganizationId()).isEmpty())
            reason = "The requested tool is not enabled for this organization.";
        else if (grant == null) reason = "Agent Badge has no least-privilege grant for this resource and action.";
        else if ("high".equals(risk) && approvalId == null) {
            result = "approval_required"; policy = "POL-APPROVAL-01";
            reason = "Sensitive action requires a recorded human approval.";
        } else if ("high".equals(risk)) {
            Approval approved = approvals.findByIdAndOrganizationId(approvalId, user.getOrganizationId())
                    .filter(value -> "approved".equals(value.getStatus()) && taskId.equals(value.getTaskId()) && agentId.equals(value.getAgentId())).orElse(null);
            if (approved != null) { result = "allow"; policy = grant.getPolicyId(); reason = "Agent grant and matching human approval are both valid."; }
            else { policy = "POL-APPROVAL-02"; reason = "Approval is missing, unapproved, or does not match the task and agent."; }
        } else {
            result = "allow"; policy = grant.getPolicyId(); reason = "User, organization, agent identity, and exact permission grant validated.";
        }
        var event = audit.record(user, taskId, agentId, "authorization", action, resource, result, reason, policy, input, null);
        return new Decision(result, policy, reason, event.getId());
    }

    public record Decision(String decision, String policyId, String rationale, String auditId) {
        public boolean allowed() { return "allow".equals(decision); }
        public boolean approvalRequired() { return "approval_required".equals(decision); }
        public Map<String, Object> toMap() { return Map.of("decision", decision, "policyId", policyId, "rationale", rationale, "auditId", auditId); }
    }
}
