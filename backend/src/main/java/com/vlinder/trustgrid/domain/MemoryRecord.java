package com.vlinder.trustgrid.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity @Table(name = "memory_records")
@Getter @Setter @NoArgsConstructor
public class MemoryRecord extends BaseEntity {
    @Column(name = "org_id", nullable = false, length = 64) private String organizationId;
    @Column(nullable = false, length = 24) private String scope;
    @Column(name = "owner_id", length = 64) private String ownerId;
    @Column(name = "team_id", length = 64) private String teamId;
    @Column(nullable = false, columnDefinition = "TEXT") private String content;
    @Column(name = "source_task_id", length = 64) private String sourceTaskId;
    @Column(name = "created_by", nullable = false, length = 64) private String createdBy;
}
