package com.vlinder.trustgrid.memory;

import com.vlinder.trustgrid.audit.AuditService;
import com.vlinder.trustgrid.domain.MemoryRecord;
import com.vlinder.trustgrid.domain.UserAccount;
import com.vlinder.trustgrid.repository.MemoryRecordRepository;
import com.vlinder.trustgrid.repository.WorkflowTaskRepository;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
public class MemoryService {
    private final MemoryRecordRepository memory;
    private final WorkflowTaskRepository tasks;
    private final AuditService audit;

    public MemoryService(MemoryRecordRepository memory, WorkflowTaskRepository tasks, AuditService audit) {
        this.memory = memory; this.tasks = tasks; this.audit = audit;
    }

    public List<Map<String, Object>> list(UserAccount user) {
        List<MemoryRecord> visible = "admin".equals(user.getRole())
                ? memory.findAllByOrganizationIdOrderByCreatedAtDesc(user.getOrganizationId())
                : memory.findVisible(user.getOrganizationId(), user.getTeamId(), user.getId());
        return visible.stream().map(this::view).toList();
    }

    @Transactional
    public Map<String, Object> create(UserAccount user, CreateMemory body) {
        if (!Set.of("user", "team", "organization").contains(body.scope())) throw new IllegalArgumentException("Memory scope is invalid.");
        if (!"user".equals(body.scope()) && !"admin".equals(user.getRole()))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only administrators can create team or organization memory.");
        if (body.sourceTaskId() != null) {
            var task = tasks.findByIdAndOrganizationId(body.sourceTaskId(), user.getOrganizationId())
                    .filter(value -> "admin".equals(user.getRole()) || value.getUserId().equals(user.getId()))
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Source workflow was not found."));
        }
        MemoryRecord row = new MemoryRecord(); row.setId("memory-" + UUID.randomUUID()); row.setOrganizationId(user.getOrganizationId());
        row.setScope(body.scope()); row.setOwnerId("user".equals(body.scope()) ? user.getId() : null);
        row.setTeamId("team".equals(body.scope()) ? user.getTeamId() : null); row.setContent(body.content().trim());
        row.setSourceTaskId(body.sourceTaskId()); row.setCreatedBy(user.getId()); memory.save(row);
        audit.record(user, body.sourceTaskId(), null, "memory", "create", body.scope() + "-memory", "allowed",
                "Memory record created in the requested authorized scope.", "POL-MEM-02",
                Map.of("scope", body.scope()), Map.of("memoryId", row.getId()));
        return view(row);
    }

    @Transactional
    public void delete(UserAccount user, String id) {
        MemoryRecord row = memory.findByIdAndOrganizationId(id, user.getOrganizationId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Memory record was not found."));
        memory.delete(row);
        audit.record(user, row.getSourceTaskId(), null, "memory", "delete", row.getScope() + "-memory", "allowed",
                "Administrator deleted an organization-scoped memory record.", "POL-MEM-03",
                Map.of("memoryId", id, "scope", row.getScope()), null);
    }

    private Map<String, Object> view(MemoryRecord row) {
        return Map.of("id", row.getId(), "scope", row.getScope(), "ownerId", row.getOwnerId() == null ? "" : row.getOwnerId(),
                "teamId", row.getTeamId() == null ? "" : row.getTeamId(), "content", row.getContent(),
                "sourceTaskId", row.getSourceTaskId() == null ? "" : row.getSourceTaskId(), "createdBy", row.getCreatedBy(),
                "createdAt", row.getCreatedAt());
    }

    public record CreateMemory(@NotBlank @Size(max = 24) String scope,
                               @NotBlank @Size(max = 2000) String content,
                               @Size(max = 64) String sourceTaskId) {}
}
