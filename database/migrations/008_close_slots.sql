ALTER TABLE appointment_slots ADD COLUMN closed_at timestamptz;
DROP INDEX provider_slot;
CREATE UNIQUE INDEX provider_slot ON appointment_slots(org_id,lower(provider),starts_at) WHERE closed_at IS NULL;
