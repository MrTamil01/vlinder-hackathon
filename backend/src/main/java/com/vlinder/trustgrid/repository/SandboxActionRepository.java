package com.vlinder.trustgrid.repository;

import com.vlinder.trustgrid.domain.SandboxAction;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface SandboxActionRepository extends JpaRepository<SandboxAction, String> {
    Optional<SandboxAction> findByIdempotencyKey(String idempotencyKey);
    long countByTaskId(String taskId);
}
