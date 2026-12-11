package com.vlinder.trustgrid.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity @Table(name = "workflows")
@Getter @Setter @NoArgsConstructor
public class WorkflowDefinition extends BaseEntity {
    @Column(name = "org_id", nullable = false, length = 64) private String organizationId;
    @Column(nullable = false, length = 180) private String name;
    @Column(nullable = false, length = 500) private String description;
    @Column(name = "is_demo", nullable = false) private boolean demo = true;
}
