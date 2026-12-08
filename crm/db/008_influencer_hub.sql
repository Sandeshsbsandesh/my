-- Influencer Hub: creator database + campaign collaborations

CREATE TABLE IF NOT EXISTS influencers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name text NOT NULL,
  email text,
  phone text,
  niche text,
  category text,
  location_city text,
  location_region text,
  platforms jsonb NOT NULL DEFAULT '[]'::jsonb,
  followers integer NOT NULL DEFAULT 0,
  engagement_rate numeric(6, 3) NOT NULL DEFAULT 0,
  pricing_inr numeric(14, 2),
  bank_details jsonb NOT NULL DEFAULT '{}'::jsonb,
  portfolio_urls jsonb NOT NULL DEFAULT '[]'::jsonb,
  notes text,
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS influencers_org_idx ON influencers (organization_id, created_at DESC);
CREATE INDEX IF NOT EXISTS influencers_org_niche_idx ON influencers (organization_id, niche);
CREATE INDEX IF NOT EXISTS influencers_org_city_idx ON influencers (organization_id, location_city);

CREATE TABLE IF NOT EXISTS influencer_collaborations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  influencer_id uuid NOT NULL REFERENCES influencers(id) ON DELETE CASCADE,
  campaign_id text,
  campaign_name text NOT NULL DEFAULT '',
  deliverables text NOT NULL DEFAULT '',
  payment_inr numeric(14, 2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'negotiation',
  content_urls jsonb NOT NULL DEFAULT '[]'::jsonb,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS influencer_collab_org_idx
  ON influencer_collaborations (organization_id, created_at DESC);
CREATE INDEX IF NOT EXISTS influencer_collab_influencer_idx
  ON influencer_collaborations (influencer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS influencer_collab_status_idx
  ON influencer_collaborations (organization_id, status);
