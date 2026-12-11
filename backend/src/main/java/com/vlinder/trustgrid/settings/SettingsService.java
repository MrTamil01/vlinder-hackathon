package com.vlinder.trustgrid.settings;

import com.vlinder.trustgrid.audit.AuditService;
import com.vlinder.trustgrid.domain.UserAccount;
import com.vlinder.trustgrid.repository.ToolRegistryRepository;
import com.vlinder.trustgrid.repository.UserAccountRepository;
import com.vlinder.trustgrid.repository.WorkflowDefinitionRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class SettingsService {
    private final UserAccountRepository users;
    private final WorkflowDefinitionRepository workflows;
    private final ToolRegistryRepository tools;
    private final AuditService audit;

    public SettingsService(UserAccountRepository users, WorkflowDefinitionRepository workflows,
                           ToolRegistryRepository tools, AuditService audit) {
        this.users = users; this.workflows = workflows; this.tools = tools; this.audit = audit;
    }

    public Map<String, Object> get(UserAccount admin) {
        List<Map<String, Object>> userViews = users.findAllByOrganizationIdOrderByDisplayName(admin.getOrganizationId()).stream()
                .map(value -> Map.<String, Object>of("id", value.getId(), "email", value.getEmail(),
                        "name", value.getDisplayName(), "role", value.getRole(), "active", value.isActive(),
                        "teamId", value.getTeamId() == null ? "" : value.getTeamId())).toList();
        List<Map<String, Object>> workflowViews = workflows.findAllByOrganizationIdOrderByName(admin.getOrganizationId()).stream()
                .map(value -> Map.<String, Object>of("id", value.getId(), "name", value.getName(), "description", value.getDescription(), "isDemo", value.isDemo())).toList();
        List<Map<String, Object>> toolViews = tools.findAllByOrganizationIdOrderByName(admin.getOrganizationId()).stream()
                .map(value -> Map.<String, Object>of("id", value.getId(), "name", value.getName(), "description", value.getDescription(),
                        "risk", value.getRisk(), "enabled", value.isEnabled(), "isDemo", value.isDemo())).toList();
        return Map.of("users", userViews, "workflows", workflowViews, "tools", toolViews,
                "security", Map.of("defaultDecision", "deny", "uploadMaxBytes", 2_097_152, "demoRuntime", true));
    }

    @Transactional
    public Map<String, Object> changeRole(UserAccount admin, String id, String role) {
        if (!Set.of("admin", "analyst", "viewer").contains(role)) throw new IllegalArgumentException("Role must be admin, analyst, or viewer.");
        UserAccount user = users.findById(id).filter(value -> value.getOrganizationId().equals(admin.getOrganizationId()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User was not found."));
        if (user.getId().equals(admin.getId()) && !role.equals("admin")) throw new IllegalArgumentException("You cannot remove your own administrator role.");
        if ("admin".equals(user.getRole()) && !role.equals("admin") && users.countByOrganizationIdAndRoleAndActiveTrue(admin.getOrganizationId(), "admin") <= 1)
            throw new IllegalArgumentException("The organization must retain at least one active administrator.");
        user.setRole(role); users.save(user);
        audit.record(admin, null, null, "settings", "change_role", "user", "allowed", "Administrator changed a user's role.",
                "POL-RBAC-01", Map.of("userId", id), Map.of("role", role));
        return Map.of("id", user.getId(), "role", user.getRole());
    }

    @Transactional
    public Map<String, Object> setActive(UserAccount admin, String id, boolean active) {
        UserAccount user = users.findById(id).filter(value -> value.getOrganizationId().equals(admin.getOrganizationId()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User was not found."));
        if (!active && user.getId().equals(admin.getId())) throw new IllegalArgumentException("You cannot disable your own active session account.");
        if (!active && "admin".equals(user.getRole()) && users.countByOrganizationIdAndRoleAndActiveTrue(admin.getOrganizationId(), "admin") <= 1)
            throw new IllegalArgumentException("The organization must retain at least one active administrator.");
        user.setActive(active); users.save(user);
        audit.record(admin, null, null, "settings", "set_user_active", "user", "allowed", "Administrator changed account access.",
                "POL-RBAC-02", Map.of("userId", id), Map.of("active", active));
        return Map.of("id", user.getId(), "active", user.isActive());
    }
}
