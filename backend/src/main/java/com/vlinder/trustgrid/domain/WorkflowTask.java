package com.vlinder.trustgrid.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity @Table(name = "tasks")
@Getter @Setter @NoArgsConstructor
public class WorkflowTask extends BaseEntity {
    @Column(name = "org_id", nullable = false, length = 64) private String organizationId;
    @Column(name = "user_id", nullable = false, length = 64) private String userId;
    @Column(name = "workflow_id", nullable = false, length = 64) private String workflowId;
    @Column(nullable = false, length = 220) private String title;
    @Column(name = "request_text", nullable = false, columnDefinition = "TEXT") private String requestText;
    @Column(nullable = false, length = 32) private String status = "pending";
    @Column(nullable = false, length = 20) private String risk = "low";
    @Column(nullable = false, length = 32) private String scenario = "normal";
    @Column(name = "document_name", length = 240) private String documentName;
    @Column(name = "document_text", columnDefinition = "LONGTEXT") private String documentText;
    @Column(name = "result_json", columnDefinition = "LONGTEXT") private String resultJson;
    @Column(name = "agent_output_json", columnDefinition = "LONGTEXT") private String agentOutputJson;
    @Column(name = "error_message", length = 800) private String errorMessage;
    @Column(nullable = false) private int attempts;
    @Column(name = "run_after", nullable = false) private Instant runAfter;
    @Column(name = "updated_at", nullable = false) private Instant updatedAt;
}
