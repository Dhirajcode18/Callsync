ALTER TABLE users ADD COLUMN manager_id uuid REFERENCES users(id) ON DELETE SET NULL;
CREATE INDEX users_manager_team ON users(org_id, manager_id) WHERE manager_id IS NOT NULL;
ALTER TABLE campaigns ADD COLUMN created_by uuid REFERENCES users(id) ON DELETE SET NULL;
