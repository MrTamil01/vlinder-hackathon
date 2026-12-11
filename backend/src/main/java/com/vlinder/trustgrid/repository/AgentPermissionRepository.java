package com.vlinder.trustgrid.repository;

import com.vlinder.trustgrid.domain.AgentPermission;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface AgentPermissionRepository extends JpaRepository<AgentPermission, Long> {
    List<AgentPermission> findAllByAgentIdOrderByResourceAscActionAsc(String agentId);
    Optional<AgentPermission> findByOrganizationIdAndAgentIdAndResourceAndAction(String organizationId, String agentId, String resource, String action);
}
