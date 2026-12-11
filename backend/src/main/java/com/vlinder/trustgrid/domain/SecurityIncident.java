package com.vlinder.trustgrid.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity @Table(name = "security_incidents")
@Getter @Setter @NoArgsConstructor
public class SecurityIncident extends BaseEntity {
    @Column(name = "org_id", nullable = false, length = 64) private String organizationId;
    @Column(name = "task_id", length = 64) private String taskId;
    @Column(name = "user_id", length = 64) private String userId;
    @Column(nullable = false, length = 80) private String category;
    @Column(nullable = false, length = 20) private String severity;
    @Column(nullable = false, length = 700) private String summary;
    @Column(name = "evidence_hash", nullable = false, columnDefinition = "CHAR(64)") private String evidenceHash;
    @Column(nullable = false, length = 400) private String resolution;
}
