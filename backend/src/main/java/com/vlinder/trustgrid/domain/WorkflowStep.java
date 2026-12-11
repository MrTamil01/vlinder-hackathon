package com.vlinder.trustgrid.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity @Table(name = "workflow_steps", uniqueConstraints = @UniqueConstraint(name = "uq_task_step", columnNames = {"task_id", "step_index"}))
@Getter @Setter @NoArgsConstructor
public class WorkflowStep extends BaseEntity {
    @Column(name = "task_id", nullable = false, length = 64) private String taskId;
    @Column(name = "agent_id", nullable = false, length = 64) private String agentId;
    @Column(name = "step_index", nullable = false) private int stepIndex;
    @Column(nullable = false, length = 32) private String status;
    @Column(name = "input_json", columnDefinition = "LONGTEXT") private String inputJson;
    @Column(name = "output_json", columnDefinition = "LONGTEXT") private String outputJson;
    @Column(nullable = false, length = 700) private String rationale;
    @Column(name = "started_at") private Instant startedAt;
    @Column(name = "finished_at") private Instant finishedAt;
}
