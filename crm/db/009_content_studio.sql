-- Content Studio: creative production with non-destructive versions

CREATE TABLE IF NOT EXISTS content_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  title text NOT NULL,
  brand_name text,
  campaign_id text,
  campaign_name text,
  content_type text NOT NULL DEFAULT 'social_post',
  platform text,
  assigned_to text,
  current_version integer NOT NULL DEFAULT 1,
  approval_status text NOT NULL DEFAULT 'draft',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS content_items_org_idx ON content_items (organization_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS content_items_org_status_idx ON content_items (organization_id, approval_status);
CREATE INDEX IF NOT EXISTS content_items_org_type_idx ON content_items (organization_id, content_type);

CREATE TABLE IF NOT EXISTS content_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  content_id uuid NOT NULL REFERENCES content_items(id) ON DELETE CASCADE,
  version_number integer NOT NULL,
  caption text NOT NULL DEFAULT '',
  hashtags text NOT NULL DEFAULT '',
  media_url text,
  notes text,
  created_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (content_id, version_number)
);

CREATE INDEX IF NOT EXISTS content_versions_content_idx
  ON content_versions (content_id, version_number DESC);
