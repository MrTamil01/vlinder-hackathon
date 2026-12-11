package com.vlinder.trustgrid.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity @Table(name = "agents")
@Getter @Setter @NoArgsConstructor
public class Agent extends BaseEntity {
    @Column(name = "org_id", nullable = false, length = 64) private String organizationId;
    @Column(nullable = false, length = 140) private String name;
    @Column(nullable = false, length = 700) private String description;
    @Column(name = "owner_id", nullable = false, length = 64) private String ownerId;
    @Column(nullable = false, length = 32) private String version = "1.0.0";
    @Column(name = "capabilities_json", nullable = false, columnDefinition = "LONGTEXT") private String capabilitiesJson = "[]";
    @Column(nullable = false, length = 24) private String status = "enabled";
    @Column(name = "is_demo", nullable = false) private boolean demo = true;
    @Column(name = "updated_at", nullable = false) private Instant updatedAt;
}
