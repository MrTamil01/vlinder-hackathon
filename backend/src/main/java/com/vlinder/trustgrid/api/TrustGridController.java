package com.vlinder.trustgrid.api;

import com.vlinder.trustgrid.agent.AgentDirectoryService;
import com.vlinder.trustgrid.audit.AuditService;
import com.vlinder.trustgrid.dashboard.DashboardService;
import com.vlinder.trustgrid.domain.UserAccount;
import com.vlinder.trustgrid.memory.MemoryService;
import com.vlinder.trustgrid.repository.AuditEventRepository;
import com.vlinder.trustgrid.security.ShieldService;
import com.vlinder.trustgrid.settings.SettingsService;
import com.vlinder.trustgrid.user.CurrentUserService;
import com.vlinder.trustgrid.workflow.WorkflowService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

@RestController
@RequestMapping("/api")
public class TrustGridController {
    private final CurrentUserService currentUsers;
    private final DashboardService dashboard;
    private final AgentDirectoryService directory;
    private final WorkflowService workflows;
    private final ShieldService shield;
    private final MemoryService memory;
    private final SettingsService settings;
    private final AuditService audit;
    private final AuditEventRepository auditEvents;
    private final ConcurrentHashMap<String, LimitWindow> createWindows = new ConcurrentHashMap<>();

    public TrustGridController(CurrentUserService currentUsers, DashboardService dashboard, AgentDirectoryService directory,
                               WorkflowService workflows, ShieldService shield, MemoryService memory,
                               SettingsService settings, AuditService audit, AuditEventRepository auditEvents) {
        this.currentUsers = currentUsers; this.dashboard = dashboard; this.directory = directory; this.workflows = workflows;
        this.shield = shield; this.memory = memory; this.settings = settings; this.audit = audit; this.auditEvents = auditEvents;
    }

    @GetMapping("/health")
    public Map<String, Object> health() { return Map.of("status", "ok", "service", "trustgrid-api", "time", Instant.now()); }

    @GetMapping("/overview")
    public Map<String, Object> overview(Authentication auth) { return dashboard.overview(currentUsers.require(auth.getName())); }

    @GetMapping("/agents")
    public Map<String, Object> agents(Authentication auth) { return Map.of("items", directory.list(currentUsers.require(auth.getName()))); }

    @GetMapping("/agents/{id}")
    public Map<String, Object> agent(@PathVariable String id, Authentication auth) { return directory.inspect(currentUsers.require(auth.getName()), id); }

    @PostMapping("/agents/register")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> register(@Valid @RequestBody AgentDirectoryService.RegisterRequest body, Authentication auth) {
        return directory.register(currentUsers.require(auth.getName()), body);
    }

    @PostMapping("/agents/{id}/status")
    public Map<String, Object> agentStatus(@PathVariable String id, @Valid @RequestBody StatusRequest body, Authentication auth) {
        return directory.setStatus(currentUsers.require(auth.getName()), id, body.status());
    }

    @GetMapping("/tasks")
    public Map<String, Object> tasks(Authentication auth) { return Map.of("items", workflows.list(currentUsers.require(auth.getName()))); }

    @GetMapping("/tasks/{id}")
    public Map<String, Object> task(@PathVariable String id, Authentication auth) { return workflows.get(currentUsers.require(auth.getName()), id); }

    @PostMapping(value = "/tasks", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.ACCEPTED)
    public Map<String, Object> createTask(@RequestParam(required = false) String title,
                                          @RequestParam(name = "request", required = false) String taskRequest,
                                          @RequestParam(defaultValue = "normal") String scenario,
                                          @RequestPart(name = "document", required = false) MultipartFile document,
                                          Authentication auth) {
        UserAccount user = currentUsers.require(auth.getName());
        enforceCreateLimit(user.getId());
        String name = null; String text = null;
        if (document != null && !document.isEmpty()) {
            var validated = shield.validateUpload(document); name = validated.filename(); text = validated.text();
        }
        return workflows.create(user, title, taskRequest, scenario, name, text);
    }

    @PostMapping("/tasks/{id}/resume")
    public Map<String, Object> resume(@PathVariable String id, Authentication auth) { return workflows.resume(currentUsers.require(auth.getName()), id); }

    @PostMapping("/tasks/{id}/pause")
    public Map<String, Object> pause(@PathVariable String id, Authentication auth) { return workflows.pause(currentUsers.require(auth.getName()), id); }

    @GetMapping("/approvals")
    public Map<String, Object> approvals(Authentication auth) { return Map.of("items", workflows.approvals(currentUsers.require(auth.getName()))); }

    @PostMapping("/approvals/{id}/decision")
    public Map<String, Object> decision(@PathVariable String id, @Valid @RequestBody DecisionRequest body, Authentication auth) {
        return workflows.decide(currentUsers.require(auth.getName()), id, body.decision(), body.note());
    }

    @GetMapping("/security")
    public Map<String, Object> security(Authentication auth) { return dashboard.security(currentUsers.require(auth.getName())); }

    @GetMapping("/audit")
    public Map<String, Object> audit(@RequestParam(required = false) String taskId, Authentication auth) {
        UserAccount user = currentUsers.require(auth.getName()); return Map.of("items", audit.list(user.getOrganizationId(), taskId));
    }

    @GetMapping("/audit/{taskId}/verify")
    public Map<String, Object> verify(@PathVariable String taskId, Authentication auth) {
        UserAccount user = currentUsers.require(auth.getName());
        if (!auditEvents.existsByOrganizationIdAndTaskId(user.getOrganizationId(), taskId)) throw new org.springframework.web.server.ResponseStatusException(HttpStatus.NOT_FOUND, "Workflow audit was not found.");
        return audit.verify(user.getOrganizationId(), taskId);
    }

    @GetMapping("/audit/{taskId}/replay")
    public Map<String, Object> replay(@PathVariable String taskId, Authentication auth) {
        UserAccount user = currentUsers.require(auth.getName());
        if (!auditEvents.existsByOrganizationIdAndTaskId(user.getOrganizationId(), taskId)) throw new org.springframework.web.server.ResponseStatusException(HttpStatus.NOT_FOUND, "Workflow audit was not found.");
        return Map.of("mode", "read_only_simulation", "reexecuted", false, "events", audit.list(user.getOrganizationId(), taskId));
    }

    @GetMapping("/memory")
    public Map<String, Object> memory(Authentication auth) { return Map.of("items", memory.list(currentUsers.require(auth.getName()))); }

    @PostMapping("/memory")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> createMemory(@Valid @RequestBody MemoryService.CreateMemory body, Authentication auth) {
        return memory.create(currentUsers.require(auth.getName()), body);
    }

    @DeleteMapping("/memory/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteMemory(@PathVariable String id, Authentication auth) { memory.delete(currentUsers.require(auth.getName()), id); }

    @GetMapping("/settings")
    public Map<String, Object> settings(Authentication auth) { return settings.get(currentUsers.require(auth.getName())); }

    @PatchMapping("/settings/users/{id}/role")
    public Map<String, Object> role(@PathVariable String id, @Valid @RequestBody RoleRequest body, Authentication auth) {
        return settings.changeRole(currentUsers.require(auth.getName()), id, body.role());
    }

    @PatchMapping("/settings/users/{id}/active")
    public Map<String, Object> active(@PathVariable String id, @Valid @RequestBody ActiveRequest body, Authentication auth) {
        return settings.setActive(currentUsers.require(auth.getName()), id, body.active());
    }

    private void enforceCreateLimit(String userId) {
        long now = System.currentTimeMillis();
        LimitWindow window = createWindows.compute(userId, (key, old) -> old == null || now - old.startedAt() > 60_000
                ? new LimitWindow(now, new AtomicInteger(1)) : new LimitWindow(old.startedAt(), new AtomicInteger(old.count().incrementAndGet())));
        if (window.count().get() > 12) throw new org.springframework.web.server.ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Workflow creation rate limit reached. Try again shortly.");
        if (createWindows.size() > 10_000) createWindows.entrySet().removeIf(entry -> now - entry.getValue().startedAt() > 60_000);
    }

    private record LimitWindow(long startedAt, AtomicInteger count) {}
    public record StatusRequest(@NotBlank @Size(max = 24) String status) {}
    public record DecisionRequest(@NotBlank @Size(max = 24) String decision, @Size(max = 500) String note) {}
    public record RoleRequest(@NotBlank @Size(max = 24) String role) {}
    public record ActiveRequest(boolean active) {}
}
