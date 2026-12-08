-- Shared integrations foundation (multi-tenant)
-- Connections, encrypted tokens, webhooks, audit, lead source / UTM

ALTER TABLE leads ADD COLUMN IF NOT EXISTS source_channel text;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS source_detail text;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS utm_source text;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS utm_medium text;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS utm_campaign text;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS utm_content text;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS utm_term text;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS external_id text;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS opted_in_whatsapp boolean NOT NULL DEFAULT false;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS opted_in_email boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS leads_org_source_idx ON leads (organization_id, source, source_channel);
CREATE INDEX IF NOT EXISTS leads_org_utm_campaign_idx ON leads (organization_id, utm_campaign);

CREATE TABLE IF NOT EXISTS integration_connections (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id     uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  provider            text NOT NULL,
  display_name        text,
  account_name        text,
  account_id          text,
  status              text NOT NULL DEFAULT 'disconnected',
  -- disconnected | connected | reconnect_required | error
  scopes_json         jsonb NOT NULL DEFAULT '[]'::jsonb,
  metadata_json       jsonb NOT NULL DEFAULT '{}'::jsonb,
  -- Encrypted blob for local/dev; production prefers vault_secret_ref (Azure Key Vault)
  token_ciphertext    text,
  token_iv            text,
  vault_secret_ref    text,
  refresh_ciphertext  text,
  refresh_iv          text,
  token_expires_at    timestamptz,
  last_sync_at        timestamptz,
  last_error          text,
  connected_by        uuid REFERENCES users(id) ON DELETE SET NULL,
  connected_at        timestamptz,
  disconnected_at     timestamptz,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, provider)
);

CREATE INDEX IF NOT EXISTS integration_connections_org_status_idx
  ON integration_connections (organization_id, status);

CREATE TABLE IF NOT EXISTS integration_webhook_events (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id     uuid REFERENCES organizations(id) ON DELETE CASCADE,
  provider            text NOT NULL,
  event_type          text,
  external_event_id   text,
  signature_valid     boolean,
  status              text NOT NULL DEFAULT 'received',
  -- received | queued | processing | completed | failed | dead
  attempt_count       integer NOT NULL DEFAULT 0,
  next_retry_at       timestamptz,
  payload             jsonb NOT NULL DEFAULT '{}'::jsonb,
  error               text,
  processed_at        timestamptz,
  created_at          timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS integration_webhook_retry_idx
  ON integration_webhook_events (status, next_retry_at)
  WHERE status IN ('queued', 'failed');

CREATE UNIQUE INDEX IF NOT EXISTS integration_webhook_external_uidx
  ON integration_webhook_events (provider, external_event_id)
  WHERE external_event_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS audit_logs (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id     uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  actor_user_id       uuid REFERENCES users(id) ON DELETE SET NULL,
  actor_type          text NOT NULL DEFAULT 'system',
  -- system | user | agent | webhook
  action              text NOT NULL,
  entity_type         text,
  entity_id           uuid,
  channel             text,
  summary             text NOT NULL,
  details             jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at          timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS audit_logs_org_created_idx
  ON audit_logs (organization_id, created_at DESC);

CREATE INDEX IF NOT EXISTS audit_logs_entity_idx
  ON audit_logs (organization_id, entity_type, entity_id, created_at DESC);

-- Unified timeline already partially covered by lead_activities;
-- extend channel vocabulary and add direction for inbox mixing.
ALTER TABLE lead_activities ADD COLUMN IF NOT EXISTS direction text NOT NULL DEFAULT 'outbound';
ALTER TABLE lead_activities ADD COLUMN IF NOT EXISTS provider text;
ALTER TABLE lead_activities ADD COLUMN IF NOT EXISTS external_id text;

CREATE INDEX IF NOT EXISTS lead_activities_org_created_idx
  ON lead_activities (organization_id, created_at DESC);

CREATE TABLE IF NOT EXISTS role_permissions (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id     uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  role                text NOT NULL,
  permission_key      text NOT NULL,
  allowed             boolean NOT NULL DEFAULT false,
  created_at          timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, role, permission_key)
);

INSERT INTO role_permissions (organization_id, role, permission_key, allowed)
SELECT o.id, r.role, p.permission_key, p.allowed
FROM organizations o
CROSS JOIN (VALUES
  ('owner'),
  ('admin'),
  ('sales'),
  ('viewer')
) AS r(role)
CROSS JOIN (VALUES
  ('integrations.connect', true),
  ('integrations.disconnect', true),
  ('social.publish', true),
  ('ads.spend', true),
  ('sequences.send', true),
  ('leads.import', true)
) AS p(permission_key, allowed)
WHERE o.slug = 'goodkarma'
  AND (
    (r.role IN ('owner', 'admin'))
    OR (r.role = 'sales' AND p.permission_key IN ('sequences.send', 'leads.import'))
    OR (r.role = 'viewer' AND false)
  )
ON CONFLICT (organization_id, role, permission_key) DO NOTHING;

-- Viewer: nothing elevated by default
INSERT INTO role_permissions (organization_id, role, permission_key, allowed)
SELECT o.id, 'viewer', p.permission_key, false
FROM organizations o
CROSS JOIN (VALUES
  ('integrations.connect'),
  ('integrations.disconnect'),
  ('social.publish'),
  ('ads.spend'),
  ('sequences.send'),
  ('leads.import')
) AS p(permission_key)
WHERE o.slug = 'goodkarma'
ON CONFLICT (organization_id, role, permission_key) DO NOTHING;
