CREATE TABLE fleet_settings (
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  agent_id text NOT NULL,
  settings jsonb NOT NULL DEFAULT '{}',
  PRIMARY KEY(org_id,agent_id)
);

CREATE TABLE fleet_runs (
  id uuid PRIMARY KEY,
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  agent_id text NOT NULL,
  event_key text,
  record jsonb NOT NULL,
  approval jsonb,
  action_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  UNIQUE (org_id, agent_id, event_key)
);
CREATE INDEX fleet_recent ON fleet_runs(org_id,created_at DESC);
CREATE INDEX fleet_pending ON fleet_runs(org_id) WHERE approval->>'status'='pending';
