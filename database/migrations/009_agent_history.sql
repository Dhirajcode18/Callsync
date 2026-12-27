CREATE TABLE agent_history (
  id uuid PRIMARY KEY,
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  agent_id uuid REFERENCES voice_drafts(id) ON DELETE SET NULL,
  agent_name text NOT NULL,
  channel text NOT NULL CHECK(channel IN ('voice','local','chat')),
  language text NOT NULL,
  started_at timestamptz NOT NULL,
  seconds int NOT NULL CHECK(seconds BETWEEN 0 AND 300),
  outcome text NOT NULL CHECK(outcome IN ('completed','failed','cancelled','limit')),
  transcript jsonb,
  audio bytea,
  mime text,
  sarvam numeric(14,4),
  livekit numeric(14,4)
);
CREATE INDEX agent_history_owner ON agent_history(org_id,user_id,started_at DESC);
ALTER TABLE agent_actions ADD COLUMN history_id uuid REFERENCES agent_history(id) ON DELETE SET NULL;
CREATE INDEX agent_action_history ON agent_actions(history_id) WHERE history_id IS NOT NULL;
