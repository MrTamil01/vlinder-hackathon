package com.vlinder.trustgrid.repository;

import com.vlinder.trustgrid.domain.WorkflowTask;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.transaction.annotation.Transactional;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface WorkflowTaskRepository extends JpaRepository<WorkflowTask, String> {
    List<WorkflowTask> findAllByOrganizationIdOrderByCreatedAtDesc(String organizationId);
    List<WorkflowTask> findTop6ByOrganizationIdOrderByCreatedAtDesc(String organizationId);
    List<WorkflowTask> findAllByOrganizationIdAndUserIdOrderByCreatedAtDesc(String organizationId, String userId);
    List<WorkflowTask> findAllByStatusIn(List<String> statuses);
    List<WorkflowTask> findFirst50ByStatusAndRunAfterLessThanEqualOrderByCreatedAtAsc(String status, Instant now);
    Optional<WorkflowTask> findByIdAndOrganizationId(String id, String organizationId);
    @Transactional
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update WorkflowTask t set t.status = 'paused', t.updatedAt = :now where t.id = :id and t.organizationId = :organizationId and t.status = 'pending'")
    int pausePending(@Param("id") String id, @Param("organizationId") String organizationId, @Param("now") Instant now);
    @Transactional
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update WorkflowTask t set t.status = 'running', t.attempts = t.attempts + 1, t.updatedAt = :now where t.id = :id and t.status = 'pending'")
    int startPending(@Param("id") String id, @Param("now") Instant now);
    long countByOrganizationIdAndStatus(String organizationId, String status);
    long countByOrganizationId(String organizationId);
}
