CREATE TABLE workspace_invitations (
  token_hash text PRIMARY KEY,
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  email text NOT NULL,
  role text NOT NULL CHECK (role IN ('super_admin','manager','agent','client')),
  contact_id uuid,
  expires_at timestamptz NOT NULL DEFAULT now()+interval '7 days',
  accepted_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((role='client') = (contact_id IS NOT NULL)),
  FOREIGN KEY(org_id,contact_id) REFERENCES contacts(org_id,id) ON DELETE CASCADE
);
CREATE INDEX workspace_invitations_org ON workspace_invitations(org_id,created_at DESC);
