import fs from "fs"
import path from "path"
import { fileURLToPath } from "url"
import { neon } from "@neondatabase/serverless"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..")
const env = Object.fromEntries(
  fs
    .readFileSync(path.join(root, ".env.local"), "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((line) => {
      const i = line.indexOf("=")
      let v = line.slice(i + 1)
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1)
      return [line.slice(0, i), v]
    }),
)
const sql = neon(env.DATABASE_URL_UNPOOLED || env.DATABASE_URL)

const statements = [
  `CREATE TABLE IF NOT EXISTS whatsapp_templates (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    name text NOT NULL,
    language text NOT NULL DEFAULT 'en',
    category text NOT NULL DEFAULT 'MARKETING',
    body_text text NOT NULL,
    variables_json jsonb NOT NULL DEFAULT '[]'::jsonb,
    meta_status text NOT NULL DEFAULT 'draft',
    -- draft | pending | approved | rejected
    meta_template_id text,
    last_synced_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (organization_id, name, language)
  )`,
  `CREATE TABLE IF NOT EXISTS inbox_messages (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    lead_id uuid REFERENCES leads(id) ON DELETE SET NULL,
    contact_id uuid REFERENCES lead_contacts(id) ON DELETE SET NULL,
    channel text NOT NULL,
    provider text,
    direction text NOT NULL DEFAULT 'inbound',
    status text NOT NULL DEFAULT 'received',
    -- received | queued | sent | delivered | read | failed | needs_approval
    body_text text,
    body_html text,
    template_name text,
    external_id text,
    window_expires_at timestamptz,
    payload jsonb NOT NULL DEFAULT '{}'::jsonb,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS inbox_messages_org_created_idx ON inbox_messages (organization_id, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS inbox_messages_lead_idx ON inbox_messages (lead_id, created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS social_posts (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    provider text NOT NULL,
    post_type text NOT NULL DEFAULT 'post',
    -- post | carousel | reel
    caption text,
    media_json jsonb NOT NULL DEFAULT '[]'::jsonb,
    status text NOT NULL DEFAULT 'draft',
    -- draft | pending_approval | approved | scheduled | published | rejected | failed
    scheduled_at timestamptz,
    published_at timestamptz,
    external_post_id text,
    metrics_json jsonb NOT NULL DEFAULT '{}'::jsonb,
    created_by uuid REFERENCES users(id) ON DELETE SET NULL,
    approved_by uuid REFERENCES users(id) ON DELETE SET NULL,
    reject_reason text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS social_posts_org_status_idx ON social_posts (organization_id, status, scheduled_at)`,
  `CREATE TABLE IF NOT EXISTS form_endpoints (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    name text NOT NULL,
    public_key text NOT NULL UNIQUE,
    sequence_id uuid REFERENCES followup_sequences(id) ON DELETE SET NULL,
    default_source text NOT NULL DEFAULT 'website_form',
    is_active boolean NOT NULL DEFAULT true,
    settings_json jsonb NOT NULL DEFAULT '{}'::jsonb,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS form_submissions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    form_endpoint_id uuid REFERENCES form_endpoints(id) ON DELETE SET NULL,
    lead_id uuid REFERENCES leads(id) ON DELETE SET NULL,
    payload jsonb NOT NULL DEFAULT '{}'::jsonb,
    utm_json jsonb NOT NULL DEFAULT '{}'::jsonb,
    ip_hash text,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS google_insights_cache (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    provider text NOT NULL,
    metric_key text NOT NULL,
    period_start date,
    period_end date,
    payload jsonb NOT NULL DEFAULT '{}'::jsonb,
    fetched_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (organization_id, provider, metric_key, period_start, period_end)
  )`,
  `ALTER TABLE sequence_steps ADD COLUMN IF NOT EXISTS channel text NOT NULL DEFAULT 'email'`,
  `ALTER TABLE sequence_steps ADD COLUMN IF NOT EXISTS whatsapp_template_id uuid`,
]

for (const statement of statements) {
  await sql.query(statement)
  console.log("ok:", statement.slice(0, 70).replace(/\s+/g, " "))
}

const orgs = await sql`select id from organizations where slug = 'goodkarma' limit 1`
if (orgs[0]) {
  const orgId = orgs[0].id
  await sql`
    insert into whatsapp_templates (organization_id, name, language, category, body_text, variables_json, meta_status)
    values
      (${orgId}, 'intro_offer', 'en', 'MARKETING',
       'Hello {{1}}, this is Zebriyo helping {{2}} simplify operations. Reply YES to continue.',
       ${JSON.stringify(["contact_name", "organisation_name"])}::jsonb, 'pending'),
      (${orgId}, 'demo_invite', 'en', 'UTILITY',
       'Hi {{1}}, your demo slot for {{2}} is ready. Reply with a preferred time.',
       ${JSON.stringify(["contact_name", "organisation_name"])}::jsonb, 'approved'),
      (${orgId}, 'stop_confirm', 'en', 'UTILITY',
       'You are unsubscribed from WhatsApp updates. Reply START to opt in again.',
       ${JSON.stringify([])}::jsonb, 'approved')
    on conflict (organization_id, name, language) do nothing
  `

  const existing = await sql`select id from form_endpoints where organization_id = ${orgId} limit 1`
  if (!existing[0]) {
    const key = `gk_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`
    await sql`
      insert into form_endpoints (organization_id, name, public_key, default_source, settings_json)
      values (
        ${orgId},
        'Website lead form',
        ${key},
        'website_form',
        ${JSON.stringify({ fields: ["name", "email", "organisation", "phone", "message"], requireOptIn: true })}::jsonb
      )
    `
    console.log("ok: form endpoint", key)
  }
}

console.log("004_channels applied")
