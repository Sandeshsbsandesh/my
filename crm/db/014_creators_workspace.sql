-- Creators workspace: brand kit + plan quotas (org-scoped, DB-synced)

CREATE TABLE IF NOT EXISTS brand_kits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  brand_name text NOT NULL DEFAULT '',
  logo_url text,
  primary_color text NOT NULL DEFAULT '#f04420',
  secondary_color text NOT NULL DEFAULT '#1c1f2a',
  font_heading text NOT NULL DEFAULT 'Bricolage Grotesque',
  font_body text NOT NULL DEFAULT 'DM Sans',
  tone text NOT NULL DEFAULT 'Warm, clear, confident',
  audience text NOT NULL DEFAULT '',
  objectives text NOT NULL DEFAULT '',
  instagram text NOT NULL DEFAULT '',
  facebook text NOT NULL DEFAULT '',
  youtube text NOT NULL DEFAULT '',
  linkedin text NOT NULL DEFAULT '',
  -- plan ceilings for usage meters
  videos_total integer NOT NULL DEFAULT 8,
  ai_videos_total integer NOT NULL DEFAULT 4,
  boosts_total integer NOT NULL DEFAULT 5,
  print_orders_total integer NOT NULL DEFAULT 10,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id)
);

CREATE INDEX IF NOT EXISTS brand_kits_org_idx ON brand_kits (organization_id);
