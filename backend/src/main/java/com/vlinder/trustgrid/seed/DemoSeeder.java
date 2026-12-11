package com.vlinder.trustgrid.seed;

import com.vlinder.trustgrid.domain.*;
import com.vlinder.trustgrid.repository.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Component
public class DemoSeeder implements ApplicationRunner {
    public static final String ORG = "org-demo";
    public static final String TEAM = "team-ops";
    private final OrganizationRepository organizations;
    private final TeamRepository teams;
    private final UserAccountRepository users;
    private final AgentRepository agents;
    private final AgentPermissionRepository permissions;
    private final WorkflowDefinitionRepository workflows;
    private final ToolRegistryRepository tools;
    private final MemoryRecordRepository memory;
    private final PasswordEncoder passwords;
    private final String adminPassword;

    public DemoSeeder(OrganizationRepository organizations, TeamRepository teams, UserAccountRepository users,
                      AgentRepository agents, AgentPermissionRepository permissions,
                      WorkflowDefinitionRepository workflows, ToolRegistryRepository tools,
                      MemoryRecordRepository memory, PasswordEncoder passwords,
                      @Value("${trustgrid.admin.password}") String adminPassword) {
        this.organizations = organizations; this.teams = teams; this.users = users; this.agents = agents;
        this.permissions = permissions; this.workflows = workflows; this.tools = tools; this.memory = memory;
        this.passwords = passwords; this.adminPassword = adminPassword;
    }

    @Override @Transactional
    public void run(ApplicationArguments args) {
        Organization org = organizations.findById(ORG).orElseGet(() -> {
            Organization value = new Organization(); value.setId(ORG); value.setName("Northstar Operations (Demo)");
            return organizations.save(value);
        });
        teams.findById(TEAM).orElseGet(() -> {
            Team team = new Team(); team.setId(TEAM); team.setOrganizationId(org.getId()); team.setName("Operations");
            return teams.save(team);
        });
        UserAccount admin = user("user-admin", "admin@trustgrid.local", "Morgan Chen", "admin", adminPassword);
        user("user-analyst", "analyst@trustgrid.local", "Alex Rivera", "analyst", "AnalystDemo!2026");

        List<AgentSeed> definitions = List.of(
                new AgentSeed("agent-orchestrator", "Orchestrator", "Plans work, discovers specialists, tracks state, and assembles reports.", "[\"task.plan\",\"agent.discover\",\"task.coordinate\"]", new String[][]{{"tasks","coordinate","POL-TASK-01"},{"agents","discover","POL-DIR-01"}}),
                new AgentSeed("agent-shield", "Security Shield", "Scans untrusted inputs and validates agent-service responses.", "[\"security.scan\",\"tool.response.validate\"]", new String[][]{{"documents","scan","POL-SHIELD-01"},{"tool-responses","validate","POL-SHIELD-02"}}),
                new AgentSeed("agent-research", "Research Agent", "Extracts relevant statements and source references from screened documents.", "[\"document.read\",\"memory.read\"]", new String[][]{{"documents","read","POL-DOC-01"},{"memory","read","POL-MEM-01"}}),
                new AgentSeed("agent-verification", "Verification Agent", "Checks extracted statements against available evidence.", "[\"evidence.verify\"]", new String[][]{{"evidence","verify","POL-EVID-01"}}),
                new AgentSeed("agent-compliance", "Compliance Agent", "Applies demo policy and risk classification rules.", "[\"policy.evaluate\"]", new String[][]{{"policies","evaluate","POL-COMP-01"}}),
                new AgentSeed("agent-action", "Action Agent", "Prepares sandbox actions and requests Checkpoint approval before execution.", "[\"sandbox.action.prepare\",\"sandbox.action.execute\"]", new String[][]{{"sandbox-actions","prepare","POL-ACT-01"},{"sandbox-actions","execute","POL-ACT-02"}})
        );
        for (AgentSeed seed : definitions) {
            Agent agent = agents.findById(seed.id()).orElseGet(() -> {
                Agent value = new Agent(); value.setId(seed.id()); value.setOrganizationId(ORG); value.setName(seed.name());
                value.setDescription(seed.description()); value.setOwnerId(admin.getId()); value.setVersion("1.0.0");
                value.setCapabilitiesJson(seed.capabilities()); value.setStatus("enabled"); value.setDemo(true); value.setUpdatedAt(Instant.now());
                return agents.save(value);
            });
            for (String[] grant : seed.grants()) {
                if (permissions.findByOrganizationIdAndAgentIdAndResourceAndAction(ORG, agent.getId(), grant[0], grant[1]).isEmpty()) {
                    AgentPermission permission = new AgentPermission(); permission.setOrganizationId(ORG); permission.setAgentId(agent.getId());
                    permission.setResource(grant[0]); permission.setAction(grant[1]); permission.setPolicyId(grant[2]); permissions.save(permission);
                }
            }
        }

        if (!workflows.existsById("workflow-policy-review")) {
            WorkflowDefinition workflow = new WorkflowDefinition(); workflow.setId("workflow-policy-review"); workflow.setOrganizationId(ORG);
            workflow.setName("Policy review and controlled action"); workflow.setDescription("Shield → research → verification → compliance → Checkpoint → action");
            workflow.setDemo(true); workflows.save(workflow);
        }
        if (!tools.existsById("tool-sandbox-action")) {
            ToolRegistryEntry tool = new ToolRegistryEntry(); tool.setId("tool-sandbox-action"); tool.setOrganizationId(ORG);
            tool.setName("Local sandbox action"); tool.setDescription("Writes a synthetic result to local MySQL; it never contacts an external system.");
            tool.setRisk("medium"); tool.setEnabled(true); tool.setDemo(true); tools.save(tool);
        }
        if (memory.countByOrganizationId(ORG) == 0) {
            addMemory("memory-team-1", "team", null, TEAM, "Demo policy reviews require source references and a second-agent verification step.", "user-admin");
            addMemory("memory-user-1", "user", "user-admin", null, "This workspace contains synthetic records for the TrustGrid hackathon demonstration.", "user-admin");
            addMemory("memory-user-2", "user", "user-analyst", null, "Analyst-only note: review vendor retention terms during the quarterly policy check.", "user-analyst");
        }
    }

    private UserAccount user(String id, String email, String name, String role, String password) {
        return users.findById(id).orElseGet(() -> {
            UserAccount account = new UserAccount(); account.setId(id); account.setOrganizationId(ORG); account.setTeamId(TEAM);
            account.setEmail(email); account.setDisplayName(name); account.setRole(role); account.setPasswordHash(passwords.encode(password)); account.setActive(true);
            return users.save(account);
        });
    }

    private void addMemory(String id, String scope, String owner, String team, String content, String creator) {
        MemoryRecord record = new MemoryRecord(); record.setId(id); record.setOrganizationId(ORG); record.setScope(scope);
        record.setOwnerId(owner); record.setTeamId(team); record.setContent(content); record.setCreatedBy(creator); memory.save(record);
    }

    private record AgentSeed(String id, String name, String description, String capabilities, String[][] grants) {}
}
