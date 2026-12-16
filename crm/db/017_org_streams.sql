-- Workspace streams = features / services / product lines for a company.
-- Leads can target all streams (stream_id null) or one stream.

CREATE TABLE IF NOT EXISTS org_streams (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name            text NOT NULL,
  description     text,
  sort_order      integer NOT NULL DEFAULT 0,
  is_active       boolean NOT NULL DEFAULT true,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS org_streams_org_idx
  ON org_streams (organization_id, is_active, sort_order, created_at);

CREATE UNIQUE INDEX IF NOT EXISTS org_streams_org_name_uidx
  ON org_streams (organization_id, lower(name));

ALTER TABLE leads
  ADD COLUMN IF NOT EXISTS stream_id uuid REFERENCES org_streams(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS leads_org_stream_idx
  ON leads (organization_id, stream_id);
