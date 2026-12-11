package com.vlinder.trustgrid.repository;

import com.vlinder.trustgrid.domain.WorkflowDefinition;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface WorkflowDefinitionRepository extends JpaRepository<WorkflowDefinition, String> {
    List<WorkflowDefinition> findAllByOrganizationIdOrderByName(String organizationId);
}
