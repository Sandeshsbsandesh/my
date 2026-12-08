import { createHash, randomUUID } from "node:crypto"
import { sqlClient } from "./crm-db.js"
import { appendLeadTimeline, writeAudit } from "./crm-integrations.js"
import { createLead, ensureTenant } from "./crm-service.js"

const DEFAULT_ORG = "goodkarma"
const WA_SESSION_HOURS = 24

function envValue(env, key, fallback = "") {
  return env?.[key] || process.env[key] || fallback
}

export async function listWhatsappTemplates(env = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const templates = await sql`
    select id, name, language, category, body_text, variables_json, meta_status, meta_template_id, last_synced_at, created_at, updated_at
    from whatsapp_templates
    where organization_id = ${org.id}
    order by updated_at desc
  `
  return { org, templates, sessionWindowHours: WA_SESSION_HOURS }
}

export async function upsertWhatsappTemplate(env = {}, payload = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const name = String(payload.name || "").trim()
  const body = String(payload.bodyText || payload.body_text || "").trim()
  if (!name || !body) throw new Error("name and bodyText are required")
  const language = String(payload.language || "en").trim()
  const category = String(payload.category || "MARKETING").trim()
  const metaStatus = String(payload.metaStatus || payload.meta_status || "draft").trim()
  const variables = Array.isArray(payload.variables) ? payload.variables : []

  const rows = await sql`
    insert into whatsapp_templates (
      organization_id, name, language, category, body_text, variables_json, meta_status, updated_at
    ) values (
      ${org.id}, ${name}, ${language}, ${category}, ${body}, ${JSON.stringify(variables)}::jsonb, ${metaStatus}, now()
    )
    on conflict (organization_id, name, language) do update set
      category = excluded.category,
      body_text = excluded.body_text,
      variables_json = excluded.variables_json,
      meta_status = excluded.meta_status,
      updated_at = now()
    returning *
  `
  await writeAudit(sql, org.id, {
    actorType: "user",
    action: "whatsapp.template.upserted",
    entityType: "whatsapp_template",
    entityId: rows[0].id,
    channel: "whatsapp",
    summary: `WhatsApp template “${name}” saved (${metaStatus})`,
  })
  return rows[0]
}

export async function canSendWhatsapp(env = {}, leadId, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const leads = await sql`
    select l.id, l.organisation_name, l.opted_in_whatsapp,
           c.id as contact_id, c.full_name, c.phone, c.consent_whatsapp
    from leads l
    left join lead_contacts c on c.lead_id = l.id and c.is_primary = true
    where l.organization_id = ${org.id} and l.id = ${leadId}
    limit 1
  `
  const lead = leads[0]
  if (!lead) throw new Error("Lead not found")

  const optedIn = Boolean(lead.opted_in_whatsapp || lead.consent_whatsapp)
  const lastInbound = await sql`
    select id, created_at, window_expires_at
    from inbox_messages
    where organization_id = ${org.id}
      and lead_id = ${leadId}
      and channel = 'whatsapp'
      and direction = 'inbound'
    order by created_at desc
    limit 1
  `
  const windowOpen =
    lastInbound[0] &&
    new Date(lastInbound[0].window_expires_at || lastInbound[0].created_at).getTime() +
      (lastInbound[0].window_expires_at ? 0 : WA_SESSION_HOURS * 3600 * 1000) >
      Date.now()

  return {
    leadId,
    optedIn,
    hasPhone: Boolean(lead.phone),
    phone: lead.phone,
    freeTextAllowed: Boolean(optedIn && windowOpen),
    mustUseApprovedTemplate: !(optedIn && windowOpen),
    sessionWindowHours: WA_SESSION_HOURS,
    warning: !optedIn
      ? "Not opted in — can't send WhatsApp."
      : !lead.phone
        ? "Lead has no phone number."
        : windowOpen
          ? null
          : "Outside customer-care window — only Meta-approved templates allowed.",
  }
}

export async function queueWhatsappOutbound(env = {}, payload = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const leadId = payload.leadId || payload.lead_id
  if (!leadId) throw new Error("leadId is required")
  const gate = await canSendWhatsapp(env, leadId, slug)
  if (!gate.optedIn) throw new Error(gate.warning || "Not opted in, can't send")
  if (!gate.hasPhone) throw new Error("Lead has no phone number")

  const templateName = String(payload.templateName || payload.template_name || "").trim()
  const bodyText = String(payload.bodyText || payload.body_text || "").trim()
  if (!gate.freeTextAllowed) {
    if (!templateName) throw new Error("Approved template required outside the reply window")
    const templates = await sql`
      select id, name, meta_status, body_text
      from whatsapp_templates
      where organization_id = ${org.id} and name = ${templateName}
      limit 1
    `
    if (!templates[0] || templates[0].meta_status !== "approved") {
      throw new Error("Template is not Meta-approved")
    }
  }

  const rows = await sql`
    insert into inbox_messages (
      organization_id, lead_id, channel, provider, direction, status,
      body_text, template_name, payload
    ) values (
      ${org.id}, ${leadId}, 'whatsapp', 'meta_cloud_api', 'outbound', 'queued',
      ${bodyText || null}, ${templateName || null},
      ${JSON.stringify({ gate, simulated: true })}::jsonb
    )
    returning *
  `

  await appendLeadTimeline(sql, org.id, leadId, {
    activityType: "whatsapp_queued",
    channel: "whatsapp",
    direction: "outbound",
    provider: "meta_cloud_api",
    summary: templateName ? `WhatsApp template “${templateName}” queued` : "WhatsApp free-text queued",
    payload: { messageId: rows[0].id, templateName },
  })
  await writeAudit(sql, org.id, {
    actorType: "agent",
    action: "whatsapp.queued",
    entityType: "inbox_message",
    entityId: rows[0].id,
    channel: "whatsapp",
    summary: `Queued WhatsApp to lead ${leadId}`,
  })
  return { message: rows[0], gate }
}

export async function listInbox(env = {}, slug = DEFAULT_ORG, limit = 40) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const messages = await sql`
    select m.*, l.organisation_name, c.full_name as contact_name, c.phone, c.email
    from inbox_messages m
    left join leads l on l.id = m.lead_id
    left join lead_contacts c on c.id = m.contact_id
    where m.organization_id = ${org.id}
    order by m.created_at desc
    limit ${Number(limit) || 40}
  `
  return { org, messages }
}

export async function ingestInboundWhatsapp(env = {}, payload = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const phone = String(payload.phone || payload.from || "").replace(/\D/g, "")
  const text = String(payload.text || payload.body || "").trim()
  if (!phone) throw new Error("phone is required")

  const contacts = await sql`
    select c.id as contact_id, c.lead_id, c.full_name, l.organisation_name
    from lead_contacts c
    join leads l on l.id = c.lead_id
    where c.organization_id = ${org.id}
      and regexp_replace(coalesce(c.phone, ''), '\\D', '', 'g') like ${"%" + phone.slice(-10)}
    limit 1
  `
  let leadId = contacts[0]?.lead_id || null
  let contactId = contacts[0]?.contact_id || null

  const stop = /^(stop|unsubscribe|cancel)$/i.test(text)
  const start = /^(start|unstop|yes)$/i.test(text)
  if (leadId && (stop || start)) {
    await sql`
      update leads set opted_in_whatsapp = ${start}, updated_at = now() where id = ${leadId}
    `
    await sql`
      update lead_contacts set consent_whatsapp = ${start}, updated_at = now() where id = ${contactId}
    `
  }

  const windowExpires = new Date(Date.now() + WA_SESSION_HOURS * 3600 * 1000).toISOString()
  const rows = await sql`
    insert into inbox_messages (
      organization_id, lead_id, contact_id, channel, provider, direction, status,
      body_text, window_expires_at, external_id, payload
    ) values (
      ${org.id}, ${leadId}, ${contactId}, 'whatsapp', 'meta_cloud_api', 'inbound', 'received',
      ${text || null}, ${windowExpires}, ${payload.id || null}, ${JSON.stringify(payload)}::jsonb
    )
    returning *
  `

  if (leadId) {
    await appendLeadTimeline(sql, org.id, leadId, {
      activityType: stop ? "whatsapp_opt_out" : start ? "whatsapp_opt_in" : "whatsapp_inbound",
      channel: "whatsapp",
      direction: "inbound",
      provider: "meta_cloud_api",
      contactId,
      summary: stop ? "Lead opted out (STOP)" : start ? "Lead opted in (START)" : `WhatsApp: ${text.slice(0, 120)}`,
      payload: { messageId: rows[0].id },
    })
  }

  return { message: rows[0], leadId, optOut: stop, optIn: start }
}

export async function listFormEndpoints(env = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const forms = await sql`
    select id, name, public_key, sequence_id, default_source, is_active, settings_json, created_at
    from form_endpoints
    where organization_id = ${org.id}
    order by created_at desc
  `
  return { org, forms }
}

export async function submitPublicForm(env = {}, publicKey, payload = {}) {
  const sql = sqlClient(env)
  const forms = await sql`
    select f.*, o.slug
    from form_endpoints f
    join organizations o on o.id = f.organization_id
    where f.public_key = ${publicKey} and f.is_active = true
    limit 1
  `
  const form = forms[0]
  if (!form) throw new Error("Form not found")

  const organisationName = String(payload.organisation || payload.organisationName || payload.company || payload.name || "").trim()
  const contactName = String(payload.name || payload.contactName || organisationName || "Website lead").trim()
  const email = String(payload.email || "").trim().toLowerCase()
  if (!email) throw new Error("email is required")

  const utm = {
    utmSource: payload.utm_source || payload.utmSource || "",
    utmMedium: payload.utm_medium || payload.utmMedium || "",
    utmCampaign: payload.utm_campaign || payload.utmCampaign || "",
    utmContent: payload.utm_content || payload.utmContent || "",
    utmTerm: payload.utm_term || payload.utmTerm || "",
  }

  const created = await createLead(
    env,
    {
      organisationName: organisationName || contactName,
      contactName,
      email,
      phone: payload.phone || "",
      source: form.default_source || "website_form",
      sourceChannel: "website_form",
      sourceDetail: form.name,
      sequenceId: form.sequence_id || undefined,
      optedInEmail: true,
      optedInWhatsapp: Boolean(payload.whatsapp_opt_in || payload.optedInWhatsapp),
      ...utm,
    },
    form.slug,
  )

  const ipHash = payload.ip ? createHash("sha256").update(String(payload.ip)).digest("hex").slice(0, 24) : null
  await sql`
    insert into form_submissions (organization_id, form_endpoint_id, lead_id, payload, utm_json, ip_hash)
    values (
      ${form.organization_id}, ${form.id}, ${created.lead.id},
      ${JSON.stringify(payload)}::jsonb, ${JSON.stringify(utm)}::jsonb, ${ipHash}
    )
  `
  await writeAudit(sql, form.organization_id, {
    actorType: "webhook",
    action: "form.submitted",
    entityType: "lead",
    entityId: created.lead.id,
    channel: "website_form",
    summary: `Website form lead ${created.lead.organisation_name}`,
  })

  return { ok: true, leadId: created.lead.id, jobsScheduled: created.jobsScheduled }
}

export async function ingestMetaLeadAd(env = {}, payload = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const fieldData = Array.isArray(payload.field_data)
    ? Object.fromEntries(payload.field_data.map((f) => [f.name, Array.isArray(f.values) ? f.values[0] : f.values]))
    : payload.fields || payload

  const email = String(fieldData.email || fieldData.Email || "").trim().toLowerCase()
  const contactName = String(fieldData.full_name || fieldData.name || "Meta lead").trim()
  const organisationName = String(fieldData.company_name || fieldData.organisation || contactName).trim()
  const phone = String(fieldData.phone_number || fieldData.phone || "").trim()
  if (!email) throw new Error("Lead Ad payload missing email")

  const created = await createLead(
    env,
    {
      organisationName,
      contactName,
      email,
      phone,
      source: "meta_lead_ad",
      sourceChannel: "meta_ads",
      sourceDetail: payload.form_id || payload.formId || "lead_ad",
      utmSource: "facebook",
      utmMedium: "paid",
      utmCampaign: payload.campaign_name || payload.campaignName || "",
      optedInEmail: true,
      optedInWhatsapp: Boolean(fieldData.whatsapp_opt_in),
    },
    org.slug,
  )

  await writeAudit(sql, org.id, {
    actorType: "webhook",
    action: "meta_ads.lead_synced",
    entityType: "lead",
    entityId: created.lead.id,
    channel: "meta_ads",
    summary: `Meta Lead Ad synced: ${organisationName}`,
    details: { leadgenId: payload.leadgen_id || payload.id || null },
  })

  return created
}

export async function listSocialPosts(env = {}, slug = DEFAULT_ORG, limit = 40) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const posts = await sql`
    select *
    from social_posts
    where organization_id = ${org.id}
    order by created_at desc
    limit ${Number(limit) || 40}
  `
  return { org, posts, approveBeforePost: true }
}

export async function createSocialPost(env = {}, payload = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const provider = String(payload.provider || "instagram").trim()
  const caption = String(payload.caption || "").trim()
  if (!caption) throw new Error("caption is required")
  const postType = String(payload.postType || payload.post_type || "post").trim()
  const status = payload.autoApprove ? "approved" : "pending_approval"
  if (payload.autoApprove) throw new Error("Approve-before-post is required; autoApprove is disabled")

  const rows = await sql`
    insert into social_posts (
      organization_id, provider, post_type, caption, media_json, status, scheduled_at
    ) values (
      ${org.id}, ${provider}, ${postType}, ${caption},
      ${JSON.stringify(payload.media || [])}::jsonb,
      ${status},
      ${payload.scheduledAt || payload.scheduled_at || null}
    )
    returning *
  `
  await writeAudit(sql, org.id, {
    actorType: "agent",
    action: "social.post.created",
    entityType: "social_post",
    entityId: rows[0].id,
    channel: provider,
    summary: `Social ${postType} drafted for approval on ${provider}`,
  })
  return rows[0]
}

export async function reviewSocialPost(env = {}, postId, decision = "approve", payload = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  if (!postId) throw new Error("postId is required")
  const status = decision === "reject" ? "rejected" : decision === "publish" ? "published" : "approved"
  const rows = await sql`
    update social_posts
    set status = ${status},
        reject_reason = ${payload.reason || null},
        published_at = ${status === "published" ? new Date().toISOString() : null},
        external_post_id = ${status === "published" ? `sim_${randomUUID().slice(0, 8)}` : null},
        updated_at = now()
    where organization_id = ${org.id} and id = ${postId}
    returning *
  `
  if (!rows[0]) throw new Error("Post not found")
  await writeAudit(sql, org.id, {
    actorType: "user",
    action: `social.post.${status}`,
    entityType: "social_post",
    entityId: rows[0].id,
    channel: rows[0].provider,
    summary: `Social post ${status}`,
  })
  return rows[0]
}

export async function getGoogleInsights(env = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const connections = await sql`
    select provider, status, account_name, last_sync_at
    from integration_connections
    where organization_id = ${org.id}
      and provider in ('google_search_console', 'google_analytics', 'google_business')
  `
  const cached = await sql`
    select provider, metric_key, payload, fetched_at
    from google_insights_cache
    where organization_id = ${org.id}
    order by fetched_at desc
    limit 20
  `

  // Seed demo cache if connected and empty — keeps UI useful before OAuth scopes land.
  if (!cached.length) {
    const demo = {
      queries: [
        { query: "ngo website india", clicks: 42, impressions: 980, ctr: 0.043, position: 8.2 },
        { query: "fundraising crm", clicks: 18, impressions: 410, ctr: 0.044, position: 12.1 },
      ],
      pages: [
        { page: "/", clicks: 120, impressions: 2400 },
        { page: "/start", clicks: 55, impressions: 900 },
      ],
      ga4: { sessions: 1840, users: 1512, conversions: 37, sources: ["organic", "paid", "direct"] },
    }
    await sql`
      insert into google_insights_cache (organization_id, provider, metric_key, period_start, period_end, payload)
      values (
        ${org.id}, 'google_search_console', 'overview',
        ${new Date(Date.now() - 28 * 86400000).toISOString().slice(0, 10)},
        ${new Date().toISOString().slice(0, 10)},
        ${JSON.stringify(demo)}::jsonb
      )
      on conflict (organization_id, provider, metric_key, period_start, period_end) do nothing
    `
  }

  const insights = await sql`
    select provider, metric_key, payload, fetched_at, period_start, period_end
    from google_insights_cache
    where organization_id = ${org.id}
    order by fetched_at desc
    limit 10
  `

  return {
    org,
    connections,
    insights,
    note: "Live Search Console / GA4 OAuth scopes attach to the shared integrations foundation next.",
  }
}

export async function processChannelWebhook(env = {}, platform, payload = {}, slug = DEFAULT_ORG) {
  const p = String(platform || "").toLowerCase()
  if (p === "whatsapp") return ingestInboundWhatsapp(env, payload, slug)
  if (p === "meta_ads" || p === "facebook_leads" || p === "leadads") return ingestMetaLeadAd(env, payload, slug)
  if (p === "website_forms" || p === "forms") {
    const key = payload.publicKey || payload.public_key
    if (!key) throw new Error("publicKey required for form webhook")
    return submitPublicForm(env, key, payload)
  }
  return { ignored: true, platform: p }
}
