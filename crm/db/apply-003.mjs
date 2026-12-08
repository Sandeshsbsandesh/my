import fs from "fs"
import path from "path"
import { fileURLToPath } from "url"
import { neon } from "@neondatabase/serverless"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..")
const envPath = path.join(root, ".env.local")

function parseEnv(raw) {
  const out = {}
  for (const line of raw.split(/\r?\n/)) {
    if (!line || line.startsWith("#")) continue
    const i = line.indexOf("=")
    if (i <= 0) continue
    let value = line.slice(i + 1)
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    out[line.slice(0, i)] = value
  }
  return out
}

const env = parseEnv(fs.readFileSync(envPath, "utf8"))
const sql = neon(env.DATABASE_URL_UNPOOLED || env.DATABASE_URL)

const statements = [
  `ALTER TABLE leads ADD COLUMN IF NOT EXISTS source_channel text`,
  `ALTER TABLE leads ADD COLUMN IF NOT EXISTS source_detail text`,
  `ALTER TABLE leads ADD COLUMN IF NOT EXISTS utm_source text`,
  `ALTER TABLE leads ADD COLUMN IF NOT EXISTS utm_medium text`,
  `ALTER TABLE leads ADD COLUMN IF NOT EXISTS utm_campaign text`,
  `ALTER TABLE leads ADD COLUMN IF NOT EXISTS utm_content text`,
  `ALTER TABLE leads ADD COLUMN IF NOT EXISTS utm_term text`,
  `ALTER TABLE leads ADD COLUMN IF NOT EXISTS external_id text`,
  `ALTER TABLE leads ADD COLUMN IF NOT EXISTS opted_in_whatsapp boolean NOT NULL DEFAULT false`,
  `ALTER TABLE leads ADD COLUMN IF NOT EXISTS opted_in_email boolean NOT NULL DEFAULT false`,
  `CREATE INDEX IF NOT EXISTS leads_org_source_idx ON leads (organization_id, source, source_channel)`,
  `CREATE INDEX IF NOT EXISTS leads_org_utm_campaign_idx ON leads (organization_id, utm_campaign)`,
  `CREATE TABLE IF NOT EXISTS integration_connections (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    provider text NOT NULL,
    display_name text,
    account_name text,
    account_id text,
    status text NOT NULL DEFAULT 'disconnected',
    scopes_json jsonb NOT NULL DEFAULT '[]'::jsonb,
    metadata_json jsonb NOT NULL DEFAULT '{}'::jsonb,
    token_ciphertext text,
    token_iv text,
    vault_secret_ref text,
    refresh_ciphertext text,
    refresh_iv text,
    token_expires_at timestamptz,
    last_sync_at timestamptz,
    last_error text,
    connected_by uuid REFERENCES users(id) ON DELETE SET NULL,
    connected_at timestamptz,
    disconnected_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (organization_id, provider)
  )`,
  `CREATE INDEX IF NOT EXISTS integration_connections_org_status_idx ON integration_connections (organization_id, status)`,
  `CREATE TABLE IF NOT EXISTS integration_webhook_events (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid REFERENCES organizations(id) ON DELETE CASCADE,
    provider text NOT NULL,
    event_type text,
    external_event_id text,
    signature_valid boolean,
    status text NOT NULL DEFAULT 'received',
    attempt_count integer NOT NULL DEFAULT 0,
    next_retry_at timestamptz,
    payload jsonb NOT NULL DEFAULT '{}'::jsonb,
    error text,
    processed_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS integration_webhook_retry_idx ON integration_webhook_events (status, next_retry_at) WHERE status IN ('queued', 'failed')`,
  `CREATE UNIQUE INDEX IF NOT EXISTS integration_webhook_external_uidx ON integration_webhook_events (provider, external_event_id) WHERE external_event_id IS NOT NULL`,
  `CREATE TABLE IF NOT EXISTS audit_logs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    actor_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
    actor_type text NOT NULL DEFAULT 'system',
    action text NOT NULL,
    entity_type text,
    entity_id uuid,
    channel text,
    summary text NOT NULL,
    details jsonb NOT NULL DEFAULT '{}'::jsonb,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS audit_logs_org_created_idx ON audit_logs (organization_id, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS audit_logs_entity_idx ON audit_logs (organization_id, entity_type, entity_id, created_at DESC)`,
  `ALTER TABLE lead_activities ADD COLUMN IF NOT EXISTS direction text NOT NULL DEFAULT 'outbound'`,
  `ALTER TABLE lead_activities ADD COLUMN IF NOT EXISTS provider text`,
  `ALTER TABLE lead_activities ADD COLUMN IF NOT EXISTS external_id text`,
  `CREATE INDEX IF NOT EXISTS lead_activities_org_created_idx ON lead_activities (organization_id, created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS role_permissions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    role text NOT NULL,
    permission_key text NOT NULL,
    allowed boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (organization_id, role, permission_key)
  )`,
]

for (const statement of statements) {
  await sql.query(statement)
  console.log("ok:", statement.slice(0, 72).replace(/\s+/g, " "))
}

const orgs = await sql`select id from organizations where slug = 'goodkarma' limit 1`
if (orgs[0]) {
  const orgId = orgs[0].id
  const matrix = [
    ["owner", "integrations.connect", true],
    ["owner", "integrations.disconnect", true],
    ["owner", "social.publish", true],
    ["owner", "ads.spend", true],
    ["owner", "sequences.send", true],
    ["owner", "leads.import", true],
    ["admin", "integrations.connect", true],
    ["admin", "integrations.disconnect", true],
    ["admin", "social.publish", true],
    ["admin", "ads.spend", true],
    ["admin", "sequences.send", true],
    ["admin", "leads.import", true],
    ["sales", "integrations.connect", false],
    ["sales", "integrations.disconnect", false],
    ["sales", "social.publish", false],
    ["sales", "ads.spend", false],
    ["sales", "sequences.send", true],
    ["sales", "leads.import", true],
    ["viewer", "integrations.connect", false],
    ["viewer", "integrations.disconnect", false],
    ["viewer", "social.publish", false],
    ["viewer", "ads.spend", false],
    ["viewer", "sequences.send", false],
    ["viewer", "leads.import", false],
  ]
  for (const [role, permissionKey, allowed] of matrix) {
    await sql`
      insert into role_permissions (organization_id, role, permission_key, allowed)
      values (${orgId}, ${role}, ${permissionKey}, ${allowed})
      on conflict (organization_id, role, permission_key)
      do update set allowed = excluded.allowed
    `
  }
  console.log("ok: role_permissions seeded for goodkarma")
}

console.log("003_integrations applied")
