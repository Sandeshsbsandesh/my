-- Boost & PR: paid promotions + public relations

CREATE TABLE IF NOT EXISTS boost_campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  brand_name text,
  campaign_id text,
  campaign_name text,
  creative_title text,
  content_id uuid REFERENCES content_items(id) ON DELETE SET NULL,
  publish_id uuid REFERENCES publish_queue(id) ON DELETE SET NULL,
  -- facebook_ads | instagram_ads | google_ads | linkedin_ads
  ad_platform text NOT NULL DEFAULT 'instagram_ads',
  ad_account text,
  audience text NOT NULL DEFAULT '',
  budget_inr numeric(14,2) NOT NULL DEFAULT 0,
  starts_on date,
  ends_on date,
  objective text NOT NULL DEFAULT 'awareness',
  -- draft | validating | live | paused | ended | failed
  status text NOT NULL DEFAULT 'draft',
  external_campaign_id text,
  external_ad_id text,
  fail_reason text,
  impressions integer NOT NULL DEFAULT 0,
  reach integer NOT NULL DEFAULT 0,
  clicks integer NOT NULL DEFAULT 0,
  conversions integer NOT NULL DEFAULT 0,
  spend_inr numeric(14,2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS boost_campaigns_org_idx
  ON boost_campaigns (organization_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS boost_campaigns_org_status_idx
  ON boost_campaigns (organization_id, status);
CREATE INDEX IF NOT EXISTS boost_campaigns_org_platform_idx
  ON boost_campaigns (organization_id, ad_platform);

CREATE TABLE IF NOT EXISTS pr_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name text NOT NULL,
  outlet text,
  beat text,
  email text,
  phone text,
  city text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS pr_contacts_org_idx
  ON pr_contacts (organization_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS pr_releases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  title text NOT NULL,
  brand_name text,
  campaign_name text,
  body text NOT NULL DEFAULT '',
  -- draft | ready | distributed | archived
  status text NOT NULL DEFAULT 'draft',
  distributed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS pr_releases_org_idx
  ON pr_releases (organization_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS pr_outreach (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  release_id uuid REFERENCES pr_releases(id) ON DELETE SET NULL,
  contact_id uuid REFERENCES pr_contacts(id) ON DELETE SET NULL,
  -- queued | sent | replied | declined | covered
  status text NOT NULL DEFAULT 'queued',
  response_notes text,
  sent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS pr_outreach_org_idx
  ON pr_outreach (organization_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS pr_coverage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  release_id uuid REFERENCES pr_releases(id) ON DELETE SET NULL,
  outlet text NOT NULL,
  headline text NOT NULL,
  url text,
  published_on date,
  sentiment text NOT NULL DEFAULT 'neutral',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS pr_coverage_org_idx
  ON pr_coverage (organization_id, published_on DESC NULLS LAST, updated_at DESC);
