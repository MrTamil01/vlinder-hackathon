package com.vlinder.trustgrid.agent;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.vlinder.trustgrid.audit.AuditService;
import com.vlinder.trustgrid.domain.Agent;
import com.vlinder.trustgrid.domain.AgentPermission;
import com.vlinder.trustgrid.domain.UserAccount;
import com.vlinder.trustgrid.repository.AgentPermissionRepository;
import com.vlinder.trustgrid.repository.AgentRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.*;

@Service
public class AgentDirectoryService {
    private static final Set<String> GRANTS = Set.of(
            "documents:read", "documents:scan", "evidence:verify", "tool-responses:validate",
            "policies:evaluate", "memory:read", "sandbox-actions:prepare", "sandbox-actions:execute");
    private final AgentRepository agents;
    private final AgentPermissionRepository permissions;
    private final ObjectMapper mapper;
    private final AuditService audit;

    public AgentDirectoryService(AgentRepository agents, AgentPermissionRepository permissions,
                                 ObjectMapper mapper, AuditService audit) {
        this.agents = agents; this.permissions = permissions; this.mapper = mapper; this.audit = audit;
    }

    public List<Map<String, Object>> list(UserAccount user) {
        return agents.findAllByOrganizationIdOrderByName(user.getOrganizationId()).stream().map(this::view).toList();
    }

    public Map<String, Object> inspect(UserAccount user, String id) {
        return agents.findByIdAndOrganizationId(id, user.getOrganizationId()).map(this::view)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Agent was not found."));
    }

    @Transactional
    public Map<String, Object> register(UserAccount user, RegisterRequest body) {
        if (body.grants().stream().anyMatch(g -> !GRANTS.contains(g.resource() + ":" + g.action())))
            throw new IllegalArgumentException("Requested grant is outside the supported least-privilege capability set.");
        Agent agent = new Agent(); agent.setOrganizationId(user.getOrganizationId()); agent.setName(body.name().trim());
        agent.setDescription(body.description().trim()); agent.setOwnerId(user.getId()); agent.setVersion(body.version());
        agent.setStatus("enabled"); agent.setDemo(false); agent.setUpdatedAt(Instant.now());
        try { agent.setCapabilitiesJson(mapper.writeValueAsString(body.capabilities())); }
        catch (Exception ex) { throw new IllegalArgumentException("Agent capabilities could not be serialized."); }
        agents.saveAndFlush(agent);
        for (GrantInput input : body.grants()) {
            AgentPermission grant = new AgentPermission(); grant.setOrganizationId(user.getOrganizationId()); grant.setAgentId(agent.getId());
            grant.setResource(input.resource()); grant.setAction(input.action()); grant.setPolicyId("POL-CUSTOM-01"); permissions.save(grant);
        }
        audit.record(user, null, agent.getId(), "directory", "register", "agent", "allowed",
                "Administrator registered an agent identity with only explicitly selected grants.", "POL-DIR-02",
                Map.of("name", agent.getName(), "grantCount", body.grants().size()), null);
        return view(agent);
    }

    @Transactional
    public Map<String, Object> setStatus(UserAccount user, String id, String status) {
        if (!Set.of("enabled", "disabled").contains(status)) throw new IllegalArgumentException("Agent status must be enabled or disabled.");
        Agent agent = agents.findByIdAndOrganizationId(id, user.getOrganizationId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Agent was not found."));
        agent.setStatus(status); agent.setUpdatedAt(Instant.now()); agents.save(agent);
        audit.record(user, null, id, "directory", "set_status", "agent", "allowed",
                "Administrator changed the registered agent's execution status.", "POL-DIR-03", Map.of("status", status), null);
        return view(agent);
    }

    private Map<String, Object> view(Agent agent) {
        List<Map<String, Object>> grants = permissions.findAllByAgentIdOrderByResourceAscActionAsc(agent.getId()).stream()
                .map(value -> Map.<String, Object>of("resource", value.getResource(), "action", value.getAction(), "policyId", value.getPolicyId())).toList();
        List<String> capabilities;
        try { capabilities = mapper.readValue(agent.getCapabilitiesJson(), new TypeReference<>() {}); }
        catch (Exception ex) { capabilities = List.of(); }
        Map<String, Object> value = new LinkedHashMap<>();
        value.put("id", agent.getId()); value.put("name", agent.getName()); value.put("description", agent.getDescription());
        value.put("ownerId", agent.getOwnerId()); value.put("version", agent.getVersion()); value.put("capabilities", capabilities);
        value.put("permissions", grants); value.put("status", agent.getStatus()); value.put("isDemo", agent.isDemo());
        value.put("createdAt", agent.getCreatedAt()); value.put("updatedAt", agent.getUpdatedAt());
        return value;
    }

    public record GrantInput(@NotBlank @Size(max = 100) String resource, @NotBlank @Size(max = 100) String action) {}
    public record RegisterRequest(@NotBlank @Size(max = 140) String name,
                                 @NotBlank @Size(max = 700) String description,
                                 @NotBlank @Pattern(regexp = "[0-9]+\\.[0-9]+\\.[0-9]+") String version,
                                 @Size(max = 12) List<@NotBlank @Size(max = 80) String> capabilities,
                                 @Size(max = 12) List<@Valid GrantInput> grants) {
        public RegisterRequest {
            capabilities = capabilities == null ? List.of() : List.copyOf(capabilities);
            grants = grants == null ? List.of() : List.copyOf(grants);
        }
    }
}
