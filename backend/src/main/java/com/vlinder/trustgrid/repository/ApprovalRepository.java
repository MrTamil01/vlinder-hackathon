package com.vlinder.trustgrid.repository;

import com.vlinder.trustgrid.domain.Approval;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface ApprovalRepository extends JpaRepository<Approval, String> {
    List<Approval> findAllByOrganizationIdOrderByCreatedAtDesc(String organizationId);
    List<Approval> findAllByOrganizationIdAndRequestedByOrderByCreatedAtDesc(String organizationId, String requestedBy);
    Optional<Approval> findFirstByTaskIdAndStatusOrderByCreatedAtDesc(String taskId, String status);
    Optional<Approval> findFirstByTaskIdAndStatusOrderByCreatedAtAsc(String taskId, String status);
    List<Approval> findAllByTaskIdAndOrganizationIdOrderByCreatedAtDesc(String taskId, String organizationId);
    Optional<Approval> findByIdAndOrganizationId(String id, String organizationId);
    long countByOrganizationIdAndStatus(String organizationId, String status);
}
