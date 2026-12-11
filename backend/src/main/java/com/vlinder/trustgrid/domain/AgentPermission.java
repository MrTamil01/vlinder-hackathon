package com.vlinder.trustgrid.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "agent_permissions", uniqueConstraints = @UniqueConstraint(name = "uq_agent_grant", columnNames = {"agent_id", "resource", "action"}))
@Getter @Setter @NoArgsConstructor
public class AgentPermission {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(name = "org_id", nullable = false, length = 64) private String organizationId;
    @Column(name = "agent_id", nullable = false, length = 64) private String agentId;
    @Column(nullable = false, length = 100) private String resource;
    @Column(nullable = false, length = 100) private String action;
    @Column(name = "policy_id", nullable = false, length = 80) private String policyId;
}
