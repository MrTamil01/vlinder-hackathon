package com.vlinder.trustgrid.repository;

import com.vlinder.trustgrid.domain.ToolRegistryEntry;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface ToolRegistryRepository extends JpaRepository<ToolRegistryEntry, String> {
    List<ToolRegistryEntry> findAllByOrganizationIdOrderByName(String organizationId);
    Optional<ToolRegistryEntry> findByIdAndOrganizationIdAndEnabledTrue(String id, String organizationId);
}
