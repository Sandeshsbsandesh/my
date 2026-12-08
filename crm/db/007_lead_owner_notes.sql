-- Lead ownership + notes for New lead form

ALTER TABLE leads
  ADD COLUMN IF NOT EXISTS notes text;

ALTER TABLE leads DROP CONSTRAINT IF EXISTS leads_assigned_user_id_fkey;

ALTER TABLE leads
  ADD CONSTRAINT leads_assigned_user_id_fkey
  FOREIGN KEY (assigned_user_id) REFERENCES app_users(id) ON DELETE SET NULL;
