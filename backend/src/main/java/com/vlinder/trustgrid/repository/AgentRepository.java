package com.vlinder.trustgrid.repository;

import com.vlinder.trustgrid.domain.Agent;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface AgentRepository extends JpaRepository<Agent, String> {
    List<Agent> findAllByOrganizationIdOrderByName(String organizationId);
    List<Agent> findAllByOrganizationIdAndStatusOrderById(String organizationId, String status);
    Optional<Agent> findByIdAndOrganizationId(String id, String organizationId);
    long countByOrganizationIdAndStatus(String organizationId, String status);
}
