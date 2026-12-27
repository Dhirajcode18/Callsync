ALTER TABLE workspace_invitations
  ADD COLUMN id uuid NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  ADD COLUMN delivery_status text NOT NULL DEFAULT 'unknown'
    CHECK (delivery_status IN ('unknown', 'pending', 'sent', 'unconfigured', 'test_recipient_only', 'failed'));
