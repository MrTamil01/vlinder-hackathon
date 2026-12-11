package com.vlinder.trustgrid.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity @Table(name = "tool_executions", uniqueConstraints = @UniqueConstraint(name = "uk_tool_idempotency", columnNames = "idempotency_key"))
@Getter @Setter @NoArgsConstructor
public class ToolExecution extends BaseEntity {
    @Column(name = "org_id", nullable = false, length = 64) private String organizationId;
    @Column(name = "task_id", nullable = false, length = 64) private String taskId;
    @Column(name = "agent_id", nullable = false, length = 64) private String agentId;
    @Column(name = "tool_id", nullable = false, length = 64) private String toolId;
    @Column(name = "idempotency_key", nullable = false, unique = true, length = 180) private String idempotencyKey;
    @Column(nullable = false, length = 32) private String status;
    @Column(name = "input_json", nullable = false, columnDefinition = "LONGTEXT") private String inputJson;
    @Column(name = "output_json", columnDefinition = "LONGTEXT") private String outputJson;
    @Column(name = "error_message", length = 700) private String errorMessage;
    @Column(name = "finished_at") private Instant finishedAt;
}
