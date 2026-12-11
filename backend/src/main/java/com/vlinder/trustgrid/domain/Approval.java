package com.vlinder.trustgrid.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity @Table(name = "approvals")
@Getter @Setter @NoArgsConstructor
public class Approval extends BaseEntity {
    @Column(name = "org_id", nullable = false, length = 64) private String organizationId;
    @Column(name = "task_id", nullable = false, length = 64) private String taskId;
    @Column(name = "agent_id", nullable = false, length = 64) private String agentId;
    @Column(name = "requested_by", nullable = false, length = 64) private String requestedBy;
    @Column(name = "decision_by", length = 64) private String decisionBy;
    @Column(name = "action_json", nullable = false, columnDefinition = "LONGTEXT") private String actionJson;
    @Column(nullable = false, length = 20) private String risk;
    @Column(nullable = false, length = 700) private String rationale;
    @Column(nullable = false, length = 24) private String status = "pending";
    @Column(name = "decision_note", length = 500) private String decisionNote;
    @Column(name = "decided_at") private Instant decidedAt;
}
