-- Design & Print: design projects (artwork/versions) + print orders (physical production)

CREATE TABLE IF NOT EXISTS print_vendors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name text NOT NULL,
  contact_name text,
  email text,
  phone text,
  city text,
  notes text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS print_vendors_org_idx
  ON print_vendors (organization_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS design_projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  title text NOT NULL,
  -- visiting_cards | brochures | flyers | posters | banners | invitations | stationery | packaging
  design_type text NOT NULL DEFAULT 'visiting_cards',
  brand_name text,
  client_name text,
  campaign_id text,
  campaign_name text,
  assigned_designer text,
  current_version integer NOT NULL DEFAULT 1,
  -- requested | in_design | pending_approval | changes_requested | approved | archived
  approval_status text NOT NULL DEFAULT 'requested',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS design_projects_org_idx
  ON design_projects (organization_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS design_projects_org_type_idx
  ON design_projects (organization_id, design_type);
CREATE INDEX IF NOT EXISTS design_projects_org_status_idx
  ON design_projects (organization_id, approval_status);

CREATE TABLE IF NOT EXISTS design_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  design_id uuid NOT NULL REFERENCES design_projects(id) ON DELETE CASCADE,
  version_number integer NOT NULL,
  artwork_url text,
  preview_notes text,
  created_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (design_id, version_number)
);

CREATE INDEX IF NOT EXISTS design_versions_design_idx
  ON design_versions (design_id, version_number DESC);

CREATE TABLE IF NOT EXISTS print_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  design_id uuid NOT NULL REFERENCES design_projects(id) ON DELETE RESTRICT,
  brand_name text,
  vendor_id uuid REFERENCES print_vendors(id) ON DELETE SET NULL,
  quantity integer NOT NULL DEFAULT 1,
  paper_type text,
  size_label text,
  finishing text,
  unit_cost_inr numeric(14,2) NOT NULL DEFAULT 0,
  total_amount_inr numeric(14,2) NOT NULL DEFAULT 0,
  delivery_date date,
  tracking_code text,
  -- draft | confirmed | with_vendor | production | quality_check | dispatch | delivered | cancelled
  order_status text NOT NULL DEFAULT 'draft',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS print_orders_org_idx
  ON print_orders (organization_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS print_orders_org_status_idx
  ON print_orders (organization_id, order_status);
CREATE INDEX IF NOT EXISTS print_orders_design_idx
  ON print_orders (design_id);
