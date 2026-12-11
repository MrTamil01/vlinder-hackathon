package com.vlinder.trustgrid.repository;

import com.vlinder.trustgrid.domain.MemoryRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface MemoryRecordRepository extends JpaRepository<MemoryRecord, String> {
    @Query("select m from MemoryRecord m where m.organizationId=:org and (m.scope='organization' or (m.scope='team' and m.teamId=:team) or (m.scope='user' and m.ownerId=:user)) order by m.createdAt desc")
    List<MemoryRecord> findVisible(@Param("org") String organizationId, @Param("team") String teamId, @Param("user") String userId);
    List<MemoryRecord> findAllByOrganizationIdOrderByCreatedAtDesc(String organizationId);
    Optional<MemoryRecord> findByIdAndOrganizationId(String id, String organizationId);
    long countByOrganizationId(String organizationId);
}
