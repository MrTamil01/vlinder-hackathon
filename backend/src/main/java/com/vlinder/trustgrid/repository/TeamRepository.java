package com.vlinder.trustgrid.repository;

import com.vlinder.trustgrid.domain.Team;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface TeamRepository extends JpaRepository<Team, String> {
    Optional<Team> findByOrganizationIdAndName(String organizationId, String name);
}
