ALTER TABLE organizations ADD COLUMN access_enabled boolean NOT NULL DEFAULT true;
ALTER TABLE client_portal_accounts ADD COLUMN access_enabled boolean NOT NULL DEFAULT true;

CREATE TABLE platform_access_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  operator_email text NOT NULL,
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  target_label text NOT NULL,
  action text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX platform_access_events_recent ON platform_access_events(created_at DESC,id DESC);
