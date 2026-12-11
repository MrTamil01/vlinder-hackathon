package com.vlinder.trustgrid.repository;

import com.vlinder.trustgrid.domain.ToolExecution;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface ToolExecutionRepository extends JpaRepository<ToolExecution, String> {
    Optional<ToolExecution> findByIdempotencyKey(String idempotencyKey);
    List<ToolExecution> findAllByTaskIdOrderByCreatedAtAsc(String taskId);
}
