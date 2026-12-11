package com.vlinder.trustgrid.repository;

import com.vlinder.trustgrid.domain.SecurityIncident;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface SecurityIncidentRepository extends JpaRepository<SecurityIncident, String> {
    List<SecurityIncident> findTop100ByOrganizationIdOrderByCreatedAtDesc(String organizationId);
    long countByOrganizationId(String organizationId);
}
