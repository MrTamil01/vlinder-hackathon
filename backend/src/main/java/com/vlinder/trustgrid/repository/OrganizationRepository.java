package com.vlinder.trustgrid.repository;

import com.vlinder.trustgrid.domain.Organization;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OrganizationRepository extends JpaRepository<Organization, String> {}
