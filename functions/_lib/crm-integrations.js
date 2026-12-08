import { createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual } from "node:crypto"
import { getConnectSchema, validateProviderCredentials } from "./crm-connect-schemas.js"
import { sqlClient } from "./crm-db.js"
import { ensureTenant } from "./crm-service.js"

const DEFAULT_ORG = "goodkarma"

/** Catalog of integrations shared across the product. */
export const INTEGRATION_CATALOG = [
  {
    provider: "whatsapp",
    name: "WhatsApp",
    group: "messaging",
    description: "Templates, sequences, inbox, delivery & read status. Opt-in required.",
    oauth: true,
    phase: 1,
  },
  {
    provider: "instagram",
    name: "Instagram",
    group: "social",
    description: "Publish posts/reels, read comments & DMs, performance.",
    oauth: true,
    phase: 1,
  },
  {
    provider: "facebook",
    name: "Facebook Page",
    group: "social",
    description: "Organic posts, comments, DMs into the shared inbox.",
    oauth: true,
    phase: 1,
  },
  {
    provider: "meta_ads",
    name: "Meta Ads",
    group: "ads",
    description: "Lead Ads sync, spend reporting, Conversions API, Click-to-WhatsApp.",
    oauth: true,
    phase: 1,
  },
  {
    provider: "google_search_console",
    name: "Google Search Console",
    group: "google",
    description: "Search queries, clicks, impressions, indexing, sitemaps.",
    oauth: true,
    phase: 2,
  },
  {
    provider: "google_analytics",
    name: "Google Analytics (GA4)",
    group: "google",
    description: "Visits, sources and conversions linked to leads.",
    oauth: true,
    phase: 2,
  },
  {
    provider: "google_business",
    name: "Google Business Profile",
    group: "google",
    description: "Reviews, posts and local search info.",
    oauth: true,
    phase: 2,
  },
  {
    provider: "google_ads",
    name: "Google Ads",
    group: "google",
    description: "Campaign spend and lead attribution (later phase).",
    oauth: true,
    phase: 3,
  },
  {
    provider: "google_calendar",
    name: "Google Calendar",
    group: "google",
    description: "Meeting booking and availability.",
    oauth: true,
    phase: 2,
  },
  {
    provider: "gmail",
    name: "Gmail",
    group: "google",
    description: "Reply reading and shared mailbox sync.",
    oauth: true,
    phase: 2,
  },
  {
    provider: "website_forms",
    name: "Website forms & widget",
    group: "capture",
    description: "Embeddable form, public API and inbound webhooks.",
    oauth: false,
    phase: 1,
  },
  {
    provider: "google_sheets",
    name: "Google Sheets",
    group: "capture",
    description: "Import leads from Sheets.",
    oauth: true,
    phase: 2,
  },
  {
    provider: "zapier",
    name: "Zapier / Make",
    group: "capture",
    description: "Catch-all connectors for any other source.",
    oauth: false,
    phase: 2,
  },
  {
    provider: "indiamart",
    name: "IndiaMART",
    group: "capture",
    description: "India B2B lead source sync.",
    oauth: false,
    phase: 3,
  },
  {
    provider: "justdial",
    name: "Justdial",
    group: "capture",
    description: "India local lead source sync.",
    oauth: false,
    phase: 3,
  },
]

function envValue(env, key, fallback = "") {
  return env?.[key] || process.env[key] || fallback
}

function tokenSecret(env) {
  const raw = envValue(env, "INTEGRATION_TOKEN_SECRET") || envValue(env, "CRM_CRON_SECRET") || "dev-only-change-me"
  return createHash("sha256").update(raw).digest()
}

export function encryptSecret(env, plain) {
  if (!plain) return { ciphertext: null, iv: null }
  const iv = randomBytes(12)
  const cipher = createCipheriv("aes-256-gcm", tokenSecret(env), iv)
  const enc = Buffer.concat([cipher.update(String(plain), "utf8"), cipher.final()])
  const tag = cipher.getAuthTag()
  return {
    ciphertext: Buffer.concat([enc, tag]).toString("base64"),
    iv: iv.toString("base64"),
  }
}

export function decryptSecret(env, ciphertext, iv) {
  if (!ciphertext || !iv) return null
  const buf = Buffer.from(ciphertext, "base64")
  const data = buf.subarray(0, buf.length - 16)
  const tag = buf.subarray(buf.length - 16)
  const decipher = createDecipheriv("aes-256-gcm", tokenSecret(env), Buffer.from(iv, "base64"))
  decipher.setAuthTag(tag)
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8")
}

export async function writeAudit(sql, orgId, entry) {
  const rows = await sql`
    insert into audit_logs (
      organization_id, actor_user_id, actor_type, action,
      entity_type, entity_id, channel, summary, details
    ) values (
      ${orgId},
      ${entry.actorUserId || null},
      ${entry.actorType || "system"},
      ${entry.action},
      ${entry.entityType || null},
      ${entry.entityId || null},
      ${entry.channel || null},
      ${entry.summary},
      ${JSON.stringify(entry.details || {})}
    )
    returning id, created_at
  `
  return rows[0]
}

export async function appendLeadTimeline(sql, orgId, leadId, entry) {
  const rows = await sql`
    insert into lead_activities (
      organization_id, lead_id, contact_id, activity_type, channel,
      direction, provider, external_id, summary, payload
    ) values (
      ${orgId},
      ${leadId},
      ${entry.contactId || null},
      ${entry.activityType},
      ${entry.channel || "system"},
      ${entry.direction || "outbound"},
      ${entry.provider || null},
      ${entry.externalId || null},
      ${entry.summary || null},
      ${JSON.stringify(entry.payload || {})}
    )
    returning id, created_at
  `
  return rows[0]
}

function connectionCard(catalogItem, row) {
  const status = row?.status || "disconnected"
  const expired =
    status === "connected" &&
    row?.token_expires_at &&
    new Date(row.token_expires_at).getTime() < Date.now()
  const meta = row?.metadata_json && typeof row.metadata_json === "object" ? row.metadata_json : {}
  const isStub = Boolean(meta.stub || meta.demo || meta.mode === "demo")
  const schema = getConnectSchema(catalogItem.provider)
  return {
    provider: catalogItem.provider,
    name: catalogItem.name,
    group: catalogItem.group,
    description: catalogItem.description,
    oauth: catalogItem.oauth,
    phase: catalogItem.phase,
    status: expired ? "reconnect_required" : status,
    connected: status === "connected" && !expired,
    isStub: status === "connected" ? isStub : false,
    connectMode: meta.mode || null,
    accountName: row?.account_name || null,
    accountId: row?.account_id || null,
    lastSyncAt: row?.last_sync_at || null,
    tokenExpiresAt: row?.token_expires_at || null,
    lastError: row?.last_error || null,
    hasSchema: Boolean(schema),
    reconnectMessage: expired
      ? "Token expired. Reconnect with fresh credentials."
      : status === "reconnect_required"
        ? "Connection needs to be renewed."
        : status === "connected" && isStub
          ? "Demo only — reconnect with real credentials."
          : null,
    connectionId: row?.id || null,
  }
}

export function getIntegrationConnectSchema(provider) {
  const item = INTEGRATION_CATALOG.find((x) => x.provider === provider)
  const schema = getConnectSchema(provider)
  if (!item || !schema) return null
  return {
    provider: item.provider,
    name: item.name,
    description: item.description,
    docs: schema.docs,
    fields: schema.fields,
  }
}

export async function listIntegrations(env = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const rows = await sql`
    select *
    from integration_connections
    where organization_id = ${org.id}
  `
  const byProvider = new Map(rows.map((r) => [r.provider, r]))
  const integrations = INTEGRATION_CATALOG.map((item) => connectionCard(item, byProvider.get(item.provider)))
  const permissions = await sql`
    select role, permission_key, allowed
    from role_permissions
    where organization_id = ${org.id}
    order by role, permission_key
  `
  return { org, integrations, permissions }
}

export async function connectIntegration(env = {}, provider, payload = {}, slug = DEFAULT_ORG) {
  const item = INTEGRATION_CATALOG.find((x) => x.provider === provider)
  if (!item) throw new Error("Unknown integration provider")
  if (!getConnectSchema(provider)) throw new Error(`No connect form for ${provider}`)

  const credentials = payload.credentials && typeof payload.credentials === "object" ? payload.credentials : payload
  // Reject silent demo tokens unless explicitly requested for local testing.
  if (payload.allowDemo === true || credentials.allowDemo === true) {
    throw new Error("Demo connect is disabled. Enter real provider credentials.")
  }

  const verified = await validateProviderCredentials(provider, credentials)
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)

  const accountName = String(verified.accountName || credentials.accountName || item.name).trim()
  const accountId = verified.accountId || null
  const accessToken = verified.accessToken
  const refreshToken = verified.refreshToken || null
  const expiresIn = Number(verified.expiresIn || 3600)
  const token = encryptSecret(env, accessToken)
  const refresh = encryptSecret(env, refreshToken)
  const vaultRef = envValue(env, "AZURE_KEY_VAULT_URI")
    ? `kv://${provider}/${org.slug}`
    : null

  const secretPayload = {
    ...(verified.secrets || {}),
    appSecret: credentials.appSecret || null,
    clientSecret: credentials.clientSecret || verified.secrets?.clientSecret || null,
    apiKey: credentials.apiKey || null,
    webhookSecret: credentials.webhookSecret || null,
    developerToken: credentials.developerToken || verified.secrets?.developerToken || null,
  }
  const encryptedExtras = encryptSecret(env, JSON.stringify(secretPayload))

  const metadata = {
    ...(verified.metadata || {}),
    stub: false,
    demo: false,
    mode: "credentials",
    extras: encryptedExtras.ciphertext
      ? { ciphertext: encryptedExtras.ciphertext, iv: encryptedExtras.iv }
      : null,
  }

  const rows = await sql`
    insert into integration_connections (
      organization_id, provider, display_name, account_name, account_id,
      status, scopes_json, metadata_json,
      token_ciphertext, token_iv, vault_secret_ref,
      refresh_ciphertext, refresh_iv, token_expires_at,
      last_sync_at, last_error, connected_at, disconnected_at, updated_at
    ) values (
      ${org.id}, ${provider}, ${item.name}, ${accountName}, ${accountId},
      'connected', ${JSON.stringify(verified.scopes || [])}, ${JSON.stringify(metadata)},
      ${token.ciphertext}, ${token.iv}, ${vaultRef},
      ${refresh.ciphertext}, ${refresh.iv},
      ${new Date(Date.now() + expiresIn * 1000).toISOString()},
      now(), null, now(), null, now()
    )
    on conflict (organization_id, provider) do update set
      display_name = excluded.display_name,
      account_name = excluded.account_name,
      account_id = excluded.account_id,
      status = 'connected',
      scopes_json = excluded.scopes_json,
      metadata_json = excluded.metadata_json,
      token_ciphertext = excluded.token_ciphertext,
      token_iv = excluded.token_iv,
      vault_secret_ref = excluded.vault_secret_ref,
      refresh_ciphertext = excluded.refresh_ciphertext,
      refresh_iv = excluded.refresh_iv,
      token_expires_at = excluded.token_expires_at,
      last_sync_at = now(),
      last_error = null,
      connected_at = now(),
      disconnected_at = null,
      updated_at = now()
    returning *
  `

  await writeAudit(sql, org.id, {
    actorType: "user",
    action: "integration.connected",
    entityType: "integration_connection",
    entityId: rows[0].id,
    channel: provider,
    summary: `Connected ${item.name} (${accountName}) with verified credentials`,
    details: { provider, accountName, accountId, vaultRef: Boolean(vaultRef), mode: "credentials" },
  })

  return connectionCard(item, rows[0])
}

export async function disconnectIntegration(env = {}, provider, slug = DEFAULT_ORG) {
  const item = INTEGRATION_CATALOG.find((x) => x.provider === provider)
  if (!item) throw new Error("Unknown integration provider")
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)

  const rows = await sql`
    update integration_connections
    set status = 'disconnected',
        token_ciphertext = null,
        token_iv = null,
        refresh_ciphertext = null,
        refresh_iv = null,
        vault_secret_ref = null,
        last_error = null,
        disconnected_at = now(),
        updated_at = now()
    where organization_id = ${org.id} and provider = ${provider}
    returning *
  `

  if (rows[0]) {
    await writeAudit(sql, org.id, {
      actorType: "user",
      action: "integration.disconnected",
      entityType: "integration_connection",
      entityId: rows[0].id,
      channel: provider,
      summary: `Disconnected ${item.name}`,
      details: { provider },
    })
  }

  return connectionCard(item, rows[0] || null)
}

export async function listAuditLogs(env = {}, slug = DEFAULT_ORG, limit = 50) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const logs = await sql`
    select id, actor_type, action, entity_type, entity_id, channel, summary, details, created_at
    from audit_logs
    where organization_id = ${org.id}
    order by created_at desc
    limit ${Number(limit) || 50}
  `
  return { org, logs }
}

export async function listLeadTimeline(env = {}, leadId, slug = DEFAULT_ORG, limit = 100) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  if (!leadId) throw new Error("leadId is required")
  const activities = await sql`
    select id, activity_type, channel, direction, provider, summary, payload, created_at
    from lead_activities
    where organization_id = ${org.id} and lead_id = ${leadId}
    order by created_at desc
    limit ${Number(limit) || 100}
  `
  return { org, leadId, activities }
}

export function verifyWebhookSignature(env, provider, rawBody, signatureHeader) {
  const secret = envValue(env, `WEBHOOK_SECRET_${String(provider).toUpperCase()}`) || envValue(env, "WEBHOOK_SECRET")
  if (!secret) return { ok: false, error: "Webhook secret not configured" }
  if (!signatureHeader) return { ok: false, error: "Missing signature" }
  const expected = createHash("sha256").update(`${secret}.${rawBody}`).digest("hex")
  const got = String(signatureHeader).replace(/^sha256=/i, "")
  try {
    const a = Buffer.from(expected)
    const b = Buffer.from(got)
    if (a.length !== b.length || !timingSafeEqual(a, b)) return { ok: false, error: "Invalid signature" }
    return { ok: true }
  } catch {
    return { ok: false, error: "Invalid signature" }
  }
}

export async function enqueueWebhook(env = {}, provider, payload, meta = {}) {
  const sql = sqlClient(env)
  const slug = meta.orgSlug || DEFAULT_ORG
  const { org } = await ensureTenant(sql, slug)
  const rows = await sql`
    insert into integration_webhook_events (
      organization_id, provider, event_type, external_event_id,
      signature_valid, status, attempt_count, next_retry_at, payload
    ) values (
      ${org.id},
      ${provider},
      ${meta.eventType || null},
      ${meta.externalEventId || null},
      ${meta.signatureValid ?? null},
      'queued',
      0,
      now(),
      ${JSON.stringify(payload || {})}
    )
    returning id, status, created_at
  `
  await writeAudit(sql, org.id, {
    actorType: "webhook",
    action: "webhook.received",
    entityType: "integration_webhook_event",
    entityId: rows[0].id,
    channel: provider,
    summary: `Webhook queued for ${provider}`,
    details: { eventType: meta.eventType || null },
  })
  return rows[0]
}
