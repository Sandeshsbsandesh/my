-- Campaign Planner: parent record for all digital marketing activity

CREATE TABLE IF NOT EXISTS marketing_campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name text NOT NULL,
  brand_name text,
  objective text NOT NULL DEFAULT 'brand_awareness',
  platforms text[] NOT NULL DEFAULT '{}',
  starts_on date,
  ends_on date,
  budget_inr numeric(14,2) NOT NULL DEFAULT 0,
  target_audience text,
  assigned_team text,
  -- draft | upcoming | active | completed | archived
  status text NOT NULL DEFAULT 'upcoming',
  notes text,
  reach integer NOT NULL DEFAULT 0,
  engagement integer NOT NULL DEFAULT 0,
  conversions integer NOT NULL DEFAULT 0,
  spend_inr numeric(14,2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS marketing_campaigns_org_idx
  ON marketing_campaigns (organization_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS marketing_campaigns_org_status_idx
  ON marketing_campaigns (organization_id, status);
CREATE INDEX IF NOT EXISTS marketing_campaigns_org_dates_idx
  ON marketing_campaigns (organization_id, starts_on, ends_on);

CREATE TABLE IF NOT EXISTS campaign_activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  campaign_id uuid NOT NULL REFERENCES marketing_campaigns(id) ON DELETE CASCADE,
  -- strategy | content | influencer | publishing | paid | reporting
  activity_type text NOT NULL,
  title text NOT NULL,
  detail text NOT NULL DEFAULT '',
  -- pending | in_progress | done
  status text NOT NULL DEFAULT 'pending',
  sort_order integer NOT NULL DEFAULT 0,
  module_path text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (campaign_id, activity_type)
);

CREATE INDEX IF NOT EXISTS campaign_activities_campaign_idx
  ON campaign_activities (campaign_id, sort_order);

ALTER TABLE publish_queue
  ADD COLUMN IF NOT EXISTS campaign_id text;
