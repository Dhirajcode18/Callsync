ALTER TABLE account_sessions ADD COLUMN selected_role text
  CHECK (selected_role IN ('agent','manager','super_admin'));
