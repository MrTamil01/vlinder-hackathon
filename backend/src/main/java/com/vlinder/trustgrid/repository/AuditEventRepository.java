package com.vlinder.trustgrid.repository;

import com.vlinder.trustgrid.domain.AuditEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface AuditEventRepository extends JpaRepository<AuditEvent, Long> {
    Optional<AuditEvent> findFirstByOrganizationIdOrderBySeqDesc(String organizationId);
    List<AuditEvent> findAllByOrganizationIdOrderBySeqAsc(String organizationId);
    List<AuditEvent> findAllByOrganizationIdAndTaskIdOrderBySeqAsc(String organizationId, String taskId);
    List<AuditEvent> findTop500ByOrganizationIdOrderBySeqDesc(String organizationId);
    long countByOrganizationIdAndDecision(String organizationId, String decision);
    boolean existsByOrganizationIdAndTaskId(String organizationId, String taskId);
}
