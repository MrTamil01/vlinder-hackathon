package com.vlinder.trustgrid.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity @Table(name = "audit_events")
@Getter @Setter @NoArgsConstructor
public class AuditEvent {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long seq;
    @Column(nullable = false, unique = true, length = 64) private String id;
    @Column(name = "org_id", nullable = false, length = 64) private String organizationId;
    @Column(name = "task_id", length = 64) private String taskId;
    @Column(name = "user_id", length = 64) private String userId;
    @Column(name = "agent_id", length = 64) private String agentId;
    @Column(name = "event_type", nullable = false, length = 80) private String eventType;
    @Column(nullable = false, length = 100) private String action;
    @Column(nullable = false, length = 140) private String resource;
    @Column(nullable = false, length = 48) private String decision;
    @Column(nullable = false, length = 700) private String rationale;
    @Column(name = "policy_id", nullable = false, length = 80) private String policyId;
    @Column(name = "input_summary", length = 800) private String inputSummary;
    @Column(name = "output_summary", length = 800) private String outputSummary;
    @Column(name = "created_at", nullable = false) private Instant createdAt;
    @Column(name = "previous_hash", nullable = false, columnDefinition = "CHAR(64)") private String previousHash;
    @Column(name = "entry_hash", nullable = false, columnDefinition = "CHAR(64)") private String entryHash;
}
