package com.vlinder.trustgrid.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity @Table(name = "sandbox_actions", uniqueConstraints = @UniqueConstraint(name = "uk_sandbox_idempotency", columnNames = "idempotency_key"))
@Getter @Setter @NoArgsConstructor
public class SandboxAction extends BaseEntity {
    @Column(name = "idempotency_key", nullable = false, unique = true, length = 180) private String idempotencyKey;
    @Column(name = "task_id", nullable = false, length = 64) private String taskId;
    @Column(name = "action_type", nullable = false, length = 80) private String actionType;
    @Column(name = "payload_json", nullable = false, columnDefinition = "LONGTEXT") private String payloadJson;
}
