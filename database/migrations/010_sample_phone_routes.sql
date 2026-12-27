CREATE TABLE sample_phone_routes (
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  number text NOT NULL,
  agent_id uuid NOT NULL REFERENCES voice_drafts(id) ON DELETE CASCADE,
  PRIMARY KEY (org_id, number)
);
