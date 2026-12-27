CREATE TABLE platform_operators (
  email text PRIMARY KEY,
  password_hash text NOT NULL
);
CREATE TABLE platform_sessions (
  token_hash text PRIMARY KEY,
  email text NOT NULL REFERENCES platform_operators(email) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
ALTER TABLE organizations ADD COLUMN voice_enabled boolean NOT NULL DEFAULT true;
ALTER TABLE organizations ADD COLUMN paid_chat_enabled boolean NOT NULL DEFAULT true;
ALTER TABLE contacts ADD CONSTRAINT contacts_org_id_unique UNIQUE (org_id,id);
CREATE TABLE client_portal_accounts (
  account_id uuid PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
  org_id uuid NOT NULL,
  contact_id uuid NOT NULL,
  UNIQUE(org_id,contact_id),
  FOREIGN KEY(org_id,contact_id) REFERENCES contacts(org_id,id) ON DELETE RESTRICT
);
