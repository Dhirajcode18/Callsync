CREATE TABLE appointment_slots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  provider text NOT NULL,
  starts_at timestamptz NOT NULL,
  created_by uuid REFERENCES users(id) ON DELETE SET NULL,
  CHECK (extract(minute from starts_at AT TIME ZONE 'Asia/Kolkata') IN (0,30)
    AND extract(second from starts_at AT TIME ZONE 'Asia/Kolkata')=0)
);
CREATE UNIQUE INDEX provider_slot ON appointment_slots(org_id,lower(provider),starts_at);

CREATE TABLE agent_actions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  performed_by uuid REFERENCES users(id) ON DELETE SET NULL,
  request_id uuid NOT NULL,
  agent_id uuid REFERENCES voice_drafts(id) ON DELETE SET NULL,
  agent_name text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('lead','book','followup','handoff')),
  contact_id uuid REFERENCES contacts(id) ON DELETE CASCADE,
  lead_id uuid REFERENCES leads(id) ON DELETE SET NULL,
  task_id uuid REFERENCES tasks(id) ON DELETE SET NULL,
  ticket_id uuid REFERENCES tickets(id) ON DELETE SET NULL,
  notes text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (org_id,performed_by,request_id)
);
CREATE TABLE appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  action_id uuid NOT NULL UNIQUE REFERENCES agent_actions(id) ON DELETE CASCADE,
  slot_id uuid NOT NULL REFERENCES appointment_slots(id) ON DELETE CASCADE,
  booked_at timestamptz NOT NULL DEFAULT now(),
  cancelled_at timestamptz,
  cancelled_by uuid REFERENCES users(id) ON DELETE SET NULL
);
CREATE UNIQUE INDEX one_active_booking ON appointments(slot_id) WHERE cancelled_at IS NULL;
CREATE INDEX agent_recent_actions ON agent_actions(org_id,created_at DESC);
