CREATE TABLE IF NOT EXISTS organizations (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(180) NOT NULL,
  created_at TIMESTAMP(6) NOT NULL
);
CREATE TABLE IF NOT EXISTS teams (
  id VARCHAR(64) PRIMARY KEY,
  org_id VARCHAR(64) NOT NULL,
  name VARCHAR(140) NOT NULL,
  created_at TIMESTAMP(6) NOT NULL,
  CONSTRAINT fk_team_org FOREIGN KEY (org_id) REFERENCES organizations(id),
  CONSTRAINT uq_team_org_name UNIQUE (org_id, name)
);
CREATE TABLE IF NOT EXISTS user_accounts (
  id VARCHAR(64) PRIMARY KEY,
  org_id VARCHAR(64) NOT NULL,
  team_id VARCHAR(64),
  email VARCHAR(190) NOT NULL UNIQUE,
  display_name VARCHAR(140) NOT NULL,
  role VARCHAR(24) NOT NULL,
  password_hash VARCHAR(100) NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP(6) NOT NULL,
  CONSTRAINT fk_user_org FOREIGN KEY (org_id) REFERENCES organizations(id),
  CONSTRAINT fk_user_team FOREIGN KEY (team_id) REFERENCES teams(id)
);
CREATE TABLE IF NOT EXISTS agents (
  id VARCHAR(64) PRIMARY KEY,
  org_id VARCHAR(64) NOT NULL,
  name VARCHAR(140) NOT NULL,
  description VARCHAR(700) NOT NULL,
  owner_id VARCHAR(64) NOT NULL,
  version VARCHAR(32) NOT NULL,
  capabilities_json LONGTEXT NOT NULL,
  status VARCHAR(24) NOT NULL,
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP(6) NOT NULL,
  updated_at TIMESTAMP(6) NOT NULL,
  KEY idx_agent_org_status (org_id, status),
  CONSTRAINT fk_agent_org FOREIGN KEY (org_id) REFERENCES organizations(id),
  CONSTRAINT fk_agent_owner FOREIGN KEY (owner_id) REFERENCES user_accounts(id)
);
CREATE TABLE IF NOT EXISTS agent_permissions (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  org_id VARCHAR(64) NOT NULL,
  agent_id VARCHAR(64) NOT NULL,
  resource VARCHAR(100) NOT NULL,
  action VARCHAR(100) NOT NULL,
  policy_id VARCHAR(80) NOT NULL,
  CONSTRAINT fk_permission_org FOREIGN KEY (org_id) REFERENCES organizations(id),
  CONSTRAINT fk_permission_agent FOREIGN KEY (agent_id) REFERENCES agents(id) ON DELETE CASCADE,
  CONSTRAINT uq_agent_grant UNIQUE (agent_id, resource, action)
);
CREATE TABLE IF NOT EXISTS workflows (
  id VARCHAR(64) PRIMARY KEY,
  org_id VARCHAR(64) NOT NULL,
  name VARCHAR(180) NOT NULL,
  description VARCHAR(500) NOT NULL,
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP(6) NOT NULL,
  CONSTRAINT fk_workflow_org FOREIGN KEY (org_id) REFERENCES organizations(id)
);
CREATE TABLE IF NOT EXISTS tool_registry (
  id VARCHAR(64) PRIMARY KEY,
  org_id VARCHAR(64) NOT NULL,
  name VARCHAR(140) NOT NULL,
  description VARCHAR(500) NOT NULL,
  risk VARCHAR(20) NOT NULL,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP(6) NOT NULL,
  CONSTRAINT fk_tool_org FOREIGN KEY (org_id) REFERENCES organizations(id)
);
CREATE TABLE IF NOT EXISTS tasks (
  id VARCHAR(64) PRIMARY KEY,
  org_id VARCHAR(64) NOT NULL,
  user_id VARCHAR(64) NOT NULL,
  workflow_id VARCHAR(64) NOT NULL,
  title VARCHAR(220) NOT NULL,
  request_text TEXT NOT NULL,
  status VARCHAR(32) NOT NULL,
  risk VARCHAR(20) NOT NULL DEFAULT 'low',
  scenario VARCHAR(32) NOT NULL DEFAULT 'normal',
  document_name VARCHAR(240),
  document_text LONGTEXT,
  result_json LONGTEXT,
  agent_output_json LONGTEXT,
  error_message VARCHAR(800),
  attempts INT NOT NULL DEFAULT 0,
  run_after TIMESTAMP(6) NOT NULL,
  created_at TIMESTAMP(6) NOT NULL,
  updated_at TIMESTAMP(6) NOT NULL,
  KEY idx_task_queue (status, run_after, created_at),
  KEY idx_task_user (org_id, user_id, created_at),
  CONSTRAINT fk_task_org FOREIGN KEY (org_id) REFERENCES organizations(id),
  CONSTRAINT fk_task_user FOREIGN KEY (user_id) REFERENCES user_accounts(id),
  CONSTRAINT fk_task_workflow FOREIGN KEY (workflow_id) REFERENCES workflows(id)
);
CREATE TABLE IF NOT EXISTS workflow_steps (
  id VARCHAR(64) PRIMARY KEY,
  created_at TIMESTAMP(6) NOT NULL,
  task_id VARCHAR(64) NOT NULL,
  agent_id VARCHAR(64) NOT NULL,
  step_index INT NOT NULL,
  status VARCHAR(32) NOT NULL,
  input_json LONGTEXT,
  output_json LONGTEXT,
  rationale VARCHAR(700) NOT NULL,
  started_at TIMESTAMP(6),
  finished_at TIMESTAMP(6),
  CONSTRAINT fk_step_task FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE,
  CONSTRAINT fk_step_agent FOREIGN KEY (agent_id) REFERENCES agents(id),
  CONSTRAINT uq_task_step UNIQUE (task_id, step_index)
);
CREATE TABLE IF NOT EXISTS tool_executions (
  id VARCHAR(64) PRIMARY KEY,
  org_id VARCHAR(64) NOT NULL,
  task_id VARCHAR(64) NOT NULL,
  agent_id VARCHAR(64) NOT NULL,
  tool_id VARCHAR(64) NOT NULL,
  idempotency_key VARCHAR(180) NOT NULL UNIQUE,
  status VARCHAR(32) NOT NULL,
  input_json LONGTEXT NOT NULL,
  output_json LONGTEXT,
  error_message VARCHAR(700),
  created_at TIMESTAMP(6) NOT NULL,
  finished_at TIMESTAMP(6),
  CONSTRAINT fk_exec_org FOREIGN KEY (org_id) REFERENCES organizations(id),
  CONSTRAINT fk_exec_task FOREIGN KEY (task_id) REFERENCES tasks(id),
  CONSTRAINT fk_exec_agent FOREIGN KEY (agent_id) REFERENCES agents(id),
  CONSTRAINT fk_exec_tool FOREIGN KEY (tool_id) REFERENCES tool_registry(id)
);
CREATE TABLE IF NOT EXISTS sandbox_actions (
  id VARCHAR(64) PRIMARY KEY,
  idempotency_key VARCHAR(180) NOT NULL UNIQUE,
  task_id VARCHAR(64) NOT NULL,
  action_type VARCHAR(80) NOT NULL,
  payload_json LONGTEXT NOT NULL,
  created_at TIMESTAMP(6) NOT NULL,
  CONSTRAINT fk_sandbox_task FOREIGN KEY (task_id) REFERENCES tasks(id)
);
CREATE TABLE IF NOT EXISTS approvals (
  id VARCHAR(64) PRIMARY KEY,
  org_id VARCHAR(64) NOT NULL,
  task_id VARCHAR(64) NOT NULL,
  agent_id VARCHAR(64) NOT NULL,
  requested_by VARCHAR(64) NOT NULL,
  decision_by VARCHAR(64),
  action_json LONGTEXT NOT NULL,
  risk VARCHAR(20) NOT NULL,
  rationale VARCHAR(700) NOT NULL,
  status VARCHAR(24) NOT NULL,
  decision_note VARCHAR(500),
  created_at TIMESTAMP(6) NOT NULL,
  decided_at TIMESTAMP(6),
  KEY idx_approval_queue (org_id, status, created_at),
  CONSTRAINT fk_approval_org FOREIGN KEY (org_id) REFERENCES organizations(id),
  CONSTRAINT fk_approval_task FOREIGN KEY (task_id) REFERENCES tasks(id),
  CONSTRAINT fk_approval_agent FOREIGN KEY (agent_id) REFERENCES agents(id),
  CONSTRAINT fk_approval_requester FOREIGN KEY (requested_by) REFERENCES user_accounts(id),
  CONSTRAINT fk_approval_decider FOREIGN KEY (decision_by) REFERENCES user_accounts(id)
);
CREATE TABLE IF NOT EXISTS security_incidents (
  id VARCHAR(64) PRIMARY KEY,
  org_id VARCHAR(64) NOT NULL,
  task_id VARCHAR(64),
  user_id VARCHAR(64),
  category VARCHAR(80) NOT NULL,
  severity VARCHAR(20) NOT NULL,
  summary VARCHAR(700) NOT NULL,
  evidence_hash CHAR(64) NOT NULL,
  resolution VARCHAR(400) NOT NULL,
  created_at TIMESTAMP(6) NOT NULL,
  KEY idx_incident_org (org_id, created_at),
  CONSTRAINT fk_incident_org FOREIGN KEY (org_id) REFERENCES organizations(id),
  CONSTRAINT fk_incident_task FOREIGN KEY (task_id) REFERENCES tasks(id),
  CONSTRAINT fk_incident_user FOREIGN KEY (user_id) REFERENCES user_accounts(id)
);
CREATE TABLE IF NOT EXISTS memory_records (
  id VARCHAR(64) PRIMARY KEY,
  org_id VARCHAR(64) NOT NULL,
  scope VARCHAR(24) NOT NULL,
  owner_id VARCHAR(64),
  team_id VARCHAR(64),
  content TEXT NOT NULL,
  source_task_id VARCHAR(64),
  created_by VARCHAR(64) NOT NULL,
  created_at TIMESTAMP(6) NOT NULL,
  KEY idx_memory_scope (org_id, scope, owner_id, team_id, created_at),
  CONSTRAINT fk_memory_org FOREIGN KEY (org_id) REFERENCES organizations(id),
  CONSTRAINT fk_memory_owner FOREIGN KEY (owner_id) REFERENCES user_accounts(id),
  CONSTRAINT fk_memory_team FOREIGN KEY (team_id) REFERENCES teams(id),
  CONSTRAINT fk_memory_task FOREIGN KEY (source_task_id) REFERENCES tasks(id),
  CONSTRAINT fk_memory_creator FOREIGN KEY (created_by) REFERENCES user_accounts(id)
);
CREATE TABLE IF NOT EXISTS audit_events (
  seq BIGINT AUTO_INCREMENT PRIMARY KEY,
  id VARCHAR(64) NOT NULL UNIQUE,
  org_id VARCHAR(64) NOT NULL,
  task_id VARCHAR(64),
  user_id VARCHAR(64),
  agent_id VARCHAR(64),
  event_type VARCHAR(80) NOT NULL,
  action VARCHAR(100) NOT NULL,
  resource VARCHAR(140) NOT NULL,
  decision VARCHAR(48) NOT NULL,
  rationale VARCHAR(700) NOT NULL,
  policy_id VARCHAR(80) NOT NULL,
  input_summary VARCHAR(800),
  output_summary VARCHAR(800),
  created_at TIMESTAMP(6) NOT NULL,
  previous_hash CHAR(64) NOT NULL,
  entry_hash CHAR(64) NOT NULL,
  KEY idx_audit_task (org_id, task_id, seq),
  CONSTRAINT fk_audit_org FOREIGN KEY (org_id) REFERENCES organizations(id),
  CONSTRAINT fk_audit_task FOREIGN KEY (task_id) REFERENCES tasks(id),
  CONSTRAINT fk_audit_user FOREIGN KEY (user_id) REFERENCES user_accounts(id),
  CONSTRAINT fk_audit_agent FOREIGN KEY (agent_id) REFERENCES agents(id)
);
