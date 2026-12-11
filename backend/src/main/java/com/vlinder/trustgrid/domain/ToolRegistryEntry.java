package com.vlinder.trustgrid.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity @Table(name = "tool_registry")
@Getter @Setter @NoArgsConstructor
public class ToolRegistryEntry extends BaseEntity {
    @Column(name = "org_id", nullable = false, length = 64) private String organizationId;
    @Column(nullable = false, length = 140) private String name;
    @Column(nullable = false, length = 500) private String description;
    @Column(nullable = false, length = 20) private String risk = "medium";
    @Column(nullable = false) private boolean enabled = true;
    @Column(name = "is_demo", nullable = false) private boolean demo = true;
}
