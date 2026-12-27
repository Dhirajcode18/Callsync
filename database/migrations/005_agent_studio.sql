ALTER TABLE voice_drafts
  DROP CONSTRAINT voice_drafts_pkey,
  ADD COLUMN id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ADD COLUMN published jsonb,
  ADD COLUMN published_at timestamptz,
  ADD COLUMN revision integer NOT NULL DEFAULT 1;

UPDATE voice_drafts SET profile = profile || jsonb_build_object(
  'name', 'Receptionist', 'voice', 'shubh', 'opening', '', 'steps', '[]'::jsonb
);
CREATE INDEX voice_drafts_owner ON voice_drafts(org_id,user_id,updated_at DESC);
