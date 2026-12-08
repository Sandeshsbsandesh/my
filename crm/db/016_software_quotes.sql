-- Custom / bring-your-own software quote requests

CREATE TABLE IF NOT EXISTS software_quotes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES organizations(id) ON DELETE SET NULL,
  name text NOT NULL,
  email text NOT NULL,
  phone text,
  company text,
  software_type text NOT NULL DEFAULT '',
  field_related text NOT NULL DEFAULT '',
  integrations text NOT NULL DEFAULT '',
  requirements text NOT NULL DEFAULT '',
  source text NOT NULL DEFAULT 'custom_software_page',
  status text NOT NULL DEFAULT 'new',
  mail_sent boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS software_quotes_created_idx
  ON software_quotes (created_at DESC);
CREATE INDEX IF NOT EXISTS software_quotes_status_idx
  ON software_quotes (status, created_at DESC);
