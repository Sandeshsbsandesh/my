-- Public website contact inquiries (#contact)

CREATE TABLE IF NOT EXISTS contact_inquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES organizations(id) ON DELETE SET NULL,
  name text NOT NULL,
  email text NOT NULL,
  phone text,
  interest text NOT NULL DEFAULT 'general',
  message text NOT NULL DEFAULT '',
  source text NOT NULL DEFAULT 'website_contact',
  status text NOT NULL DEFAULT 'new',
  mail_sent boolean NOT NULL DEFAULT false,
  meta_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS contact_inquiries_created_idx
  ON contact_inquiries (created_at DESC);
CREATE INDEX IF NOT EXISTS contact_inquiries_status_idx
  ON contact_inquiries (status, created_at DESC);
CREATE INDEX IF NOT EXISTS contact_inquiries_email_idx
  ON contact_inquiries (email);
