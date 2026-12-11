package com.vlinder.trustgrid.repository;

import com.vlinder.trustgrid.domain.WorkflowStep;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface WorkflowStepRepository extends JpaRepository<WorkflowStep, String> {
    List<WorkflowStep> findAllByTaskIdOrderByStepIndex(String taskId);
    Optional<WorkflowStep> findByTaskIdAndStepIndex(String taskId, int stepIndex);
    long countByTaskId(String taskId);
}
