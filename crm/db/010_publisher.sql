-- Publisher: schedule + publish queue (social media control centre)

CREATE TABLE IF NOT EXISTS publish_queue (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  content_id uuid REFERENCES content_items(id) ON DELETE SET NULL,
  title text NOT NULL,
  caption text NOT NULL DEFAULT '',
  hashtags text NOT NULL DEFAULT '',
  media_url text,
  platform text NOT NULL DEFAULT 'instagram',
  -- draft | pending_approval | approved | scheduled | publishing | published | failed
  status text NOT NULL DEFAULT 'draft',
  scheduled_at timestamptz,
  published_at timestamptz,
  external_post_id text,
  fail_reason text,
  campaign_name text,
  created_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS publish_queue_org_status_idx
  ON publish_queue (organization_id, status, scheduled_at);

CREATE INDEX IF NOT EXISTS publish_queue_org_calendar_idx
  ON publish_queue (organization_id, scheduled_at);

CREATE INDEX IF NOT EXISTS publish_queue_content_idx
  ON publish_queue (content_id);
