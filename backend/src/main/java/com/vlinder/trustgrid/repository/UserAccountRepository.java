package com.vlinder.trustgrid.repository;

import com.vlinder.trustgrid.domain.UserAccount;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface UserAccountRepository extends JpaRepository<UserAccount, String> {
    Optional<UserAccount> findByEmailIgnoreCase(String email);
    List<UserAccount> findAllByOrganizationIdOrderByDisplayName(String organizationId);
    long countByOrganizationIdAndRoleAndActiveTrue(String organizationId, String role);
}
