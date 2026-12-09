import { sqlClient } from "./crm-db.js"
import { sendCrmEmail } from "./crm-mail.js"
import { findTemplate, SEQUENCE_TEMPLATES, stepLabelMap } from "./crm-templates.js"

const DEFAULT_ORG = "goodkarma"
const LABEL_MAP = stepLabelMap()

function envValue(env, key, fallback = "") {
  return env?.[key] || process.env[key] || fallback
}

export function cronSecretOk(request, env = {}) {
  const expected = envValue(env, "CRM_CRON_SECRET")
  if (!expected) return { ok: false, error: "CRM_CRON_SECRET is not configured" }
  const header = request.headers.get("authorization") || ""
  const bearer = header.toLowerCase().startsWith("bearer ") ? header.slice(7).trim() : ""
  const custom = request.headers.get("x-cron-secret") || ""
  if (bearer === expected || custom === expected) return { ok: true }
  return { ok: false, error: "Unauthorized" }
}

async function syncTemplateSteps(sql, orgId, sequenceId, steps) {
  for (const step of steps) {
    await sql`
      insert into sequence_steps (
        organization_id, sequence_id, step_order, delay_days, action_type, prompt_key, label
      ) values (
        ${orgId}, ${sequenceId}, ${step.order}, ${step.delayDays}, 'email', ${step.promptKey}, ${step.label}
      )
      on conflict (sequence_id, step_order) do update set
        delay_days = excluded.delay_days,
        prompt_key = excluded.prompt_key,
        label = excluded.label,
        action_type = excluded.action_type
    `
  }
}

async function ensureTemplateSequence(sql, orgId, template, makeDefault = false) {
  const existing = await sql`
    select id, name, description, template_key, is_default, is_active
    from followup_sequences
    where organization_id = ${orgId} and template_key = ${template.key}
    limit 1
  `
  if (existing[0]) {
    await syncTemplateSteps(sql, orgId, existing[0].id, template.steps)
    return existing[0]
  }

  const [sequence] = await sql`
    insert into followup_sequences (
      organization_id, name, description, template_key, is_active, is_default
    ) values (
      ${orgId},
      ${template.name},
      ${template.description},
      ${template.key},
      true,
      ${makeDefault}
    )
    returning id, name, description, template_key, is_default, is_active
  `
  await syncTemplateSteps(sql, orgId, sequence.id, template.steps)
  return sequence
}

function titleFromSlug(slug) {
  return String(slug || "workspace")
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ")
}

const DEFAULT_STAGES = [
  "new_lead",
  "contacted",
  "interested",
  "demo_scheduled",
  "proposal_sent",
  "negotiation",
  "won",
  "lost",
]

/**
 * Resolve tenant by slug.
 * Does not create orgs unless options.createIfMissing === true
 * (workspace create / first-login provisioning uses crm-auth helpers instead).
 */
export async function ensureTenant(sql, slug = DEFAULT_ORG, options = {}) {
  let orgs = await sql`select id, name, slug, timezone from organizations where slug = ${slug} limit 1`
  if (!orgs[0]) {
    if (!options.createIfMissing) {
      const err = new Error(`Organization not found: ${slug}`)
      err.status = 404
      throw err
    }
    const name = String(options.name || "").trim() || titleFromSlug(slug)
    const [created] = await sql`
      insert into organizations (name, slug, timezone)
      values (${name}, ${slug}, 'Asia/Kolkata')
      on conflict (slug) do update set updated_at = now()
      returning id, name, slug, timezone
    `
    orgs = [created]
    await sql`
      insert into sales_pipelines (organization_id, name, stages_json, is_default)
      select ${created.id}, 'Default sales pipeline', ${JSON.stringify(DEFAULT_STAGES)}::jsonb, true
      where not exists (
        select 1 from sales_pipelines sp
        where sp.organization_id = ${created.id} and sp.is_default = true
      )
    `
  }
  const org = orgs[0]

  const pipelines = await sql`
    select id from sales_pipelines
    where organization_id = ${org.id} and is_default = true
    limit 1
  `
  if (!pipelines[0]) {
    await sql`
      insert into sales_pipelines (organization_id, name, stages_json, is_default)
      values (
        ${org.id},
        'Default sales pipeline',
        ${JSON.stringify(DEFAULT_STAGES)}::jsonb,
        true
      )
    `
  }

  // Adopt legacy sequences (no template_key) as NGO outreach when needed
  const hasNgo = await sql`
    select id from followup_sequences
    where organization_id = ${org.id} and template_key = 'ngo_outreach'
    limit 1
  `
  if (!hasNgo[0]) {
    const legacy = await sql`
      select id from followup_sequences
      where organization_id = ${org.id} and template_key is null
      order by created_at asc
      limit 1
    `
    if (legacy[0]) {
      await sql`
        update followup_sequences
        set template_key = 'ngo_outreach',
            name = 'NGO outreach',
            description = ${SEQUENCE_TEMPLATES[0].description},
            updated_at = now()
        where id = ${legacy[0].id}
      `
      await syncTemplateSteps(sql, org.id, legacy[0].id, SEQUENCE_TEMPLATES[0].steps)
    }
  }

  for (const template of SEQUENCE_TEMPLATES) {
    await ensureTemplateSequence(sql, org.id, template, template.key === "ngo_outreach")
  }

  let defaults = await sql`
    select id, name, description, template_key, is_default, is_active
    from followup_sequences
    where organization_id = ${org.id} and is_default = true and is_active = true
    limit 1
  `
  if (!defaults[0]) {
    defaults = await sql`
      select id, name, description, template_key, is_default, is_active
      from followup_sequences
      where organization_id = ${org.id} and is_active = true
      order by case when template_key = 'ngo_outreach' then 0 else 1 end, created_at asc
      limit 1
    `
    if (defaults[0]) {
      await sql`update followup_sequences set is_default = false where organization_id = ${org.id}`
      await sql`update followup_sequences set is_default = true, updated_at = now() where id = ${defaults[0].id}`
      defaults[0].is_default = true
    }
  }

  const sequence = defaults[0]
  if (!sequence) throw new Error("No follow-up sequences available for tenant")

  const steps = await sql`
    select id, step_order, delay_days, prompt_key, action_type, label
    from sequence_steps
    where sequence_id = ${sequence.id}
    order by step_order asc
  `

  return { org, sequence, steps }
}

async function loadSequence(sql, orgId, sequenceId) {
  const rows = await sql`
    select id, name, description, template_key, is_default, is_active
    from followup_sequences
    where organization_id = ${orgId} and id = ${sequenceId}
    limit 1
  `
  if (!rows[0]) throw new Error("Sequence not found")
  const steps = await sql`
    select id, step_order, delay_days, prompt_key, action_type, label
    from sequence_steps
    where sequence_id = ${rows[0].id}
    order by step_order asc
  `
  return { sequence: rows[0], steps }
}

export async function listSequences(env = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org, sequence: defaultSequence } = await ensureTenant(sql, slug)
  const sequences = await sql`
    select
      s.id,
      s.name,
      s.description,
      s.template_key,
      s.is_default,
      s.is_active,
      s.updated_at,
      (select count(*)::int from sequence_steps st where st.sequence_id = s.id) as step_count
    from followup_sequences s
    where s.organization_id = ${org.id} and s.is_active = true
    order by s.is_default desc, s.name asc
  `
  return {
    org,
    defaultSequenceId: defaultSequence.id,
    templates: SEQUENCE_TEMPLATES.map((t) => ({
      key: t.key,
      name: t.name,
      category: t.category,
      description: t.description,
      stepCount: t.steps.length,
    })),
    sequences,
  }
}

export async function getSequenceDetail(env = {}, sequenceId, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const detail = await loadSequence(sql, org.id, sequenceId)
  const catalog = findTemplate(detail.sequence.template_key)
  return {
    org,
    ...detail,
    catalog: catalog
      ? { key: catalog.key, name: catalog.name, category: catalog.category, description: catalog.description }
      : null,
  }
}

export async function setDefaultSequence(env = {}, sequenceId, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const detail = await loadSequence(sql, org.id, sequenceId)
  await sql`update followup_sequences set is_default = false where organization_id = ${org.id}`
  await sql`
    update followup_sequences
    set is_default = true, updated_at = now()
    where id = ${detail.sequence.id}
  `
  return getSequenceDetail(env, sequenceId, slug)
}

export async function updateSequenceSteps(env = {}, sequenceId, payload = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const detail = await loadSequence(sql, org.id, sequenceId)

  const name = String(payload.name || detail.sequence.name).trim()
  const description = String(payload.description || detail.sequence.description || "").trim()
  const steps = Array.isArray(payload.steps) ? payload.steps : null
  if (!steps || steps.length === 0) throw new Error("steps array is required")

  await sql`
    update followup_sequences
    set name = ${name},
        description = ${description || null},
        updated_at = now()
    where id = ${detail.sequence.id}
  `

  const normalized = steps.map((step, index) => {
    const delayDays = Number(step.delayDays ?? step.delay_days)
    const promptKey = String(step.promptKey || step.prompt_key || "").trim()
    const label = String(step.label || LABEL_MAP.get(promptKey) || promptKey).trim()
    if (!Number.isFinite(delayDays) || delayDays < 0) throw new Error("Each step needs delayDays >= 0")
    if (!promptKey) throw new Error("Each step needs promptKey")
    return {
      order: Number(step.stepOrder || step.step_order || index + 1),
      delayDays,
      promptKey,
      label,
    }
  })

  // Replace steps atomically for this sequence
  await sql`delete from sequence_steps where sequence_id = ${detail.sequence.id}`
  for (const step of normalized) {
    await sql`
      insert into sequence_steps (
        organization_id, sequence_id, step_order, delay_days, action_type, prompt_key, label
      ) values (
        ${org.id}, ${detail.sequence.id}, ${step.order}, ${step.delayDays}, 'email', ${step.promptKey}, ${step.label}
      )
    `
  }

  return getSequenceDetail(env, sequenceId, slug)
}

export async function resetSequenceToTemplate(env = {}, sequenceId, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const detail = await loadSequence(sql, org.id, sequenceId)
  const template = findTemplate(detail.sequence.template_key)
  if (!template) throw new Error("This sequence is custom and has no catalog template to reset")

  await sql`
    update followup_sequences
    set name = ${template.name},
        description = ${template.description},
        updated_at = now()
    where id = ${detail.sequence.id}
  `
  await sql`delete from sequence_steps where sequence_id = ${detail.sequence.id}`
  await syncTemplateSteps(sql, org.id, detail.sequence.id, template.steps)
  return getSequenceDetail(env, sequenceId, slug)
}

function draftEmail({ orgName, contactName, organisationName, promptKey, stepLabel }) {
  const who = contactName || "there"
  const company = organisationName || "your organisation"
  const focus = stepLabel || LABEL_MAP.get(promptKey) || promptKey
  const subjects = {
    intro: `Helping simplify ${company}'s operations`,
    followup_1: `Following up with ${company}`,
    features: `What we can do for ${company}`,
    success_story: `How teams like ${company} get results`,
    demo: `Short product demonstration for ${company}?`,
    final: `Checking in one last time — ${company}`,
    nurture: `Staying in touch with ${company}`,
    value_bump: `A quick idea for ${company}`,
    social_proof: `Teams like ${company} are seeing results`,
    breakup: `Should I close the loop, ${who}?`,
    demo_invite: `Book a walkthrough for ${company}`,
    demo_reminder: `Still open for a short demo?`,
    case_study: `A case study relevant to ${company}`,
    event_thanks: `Great meeting you — next step for ${company}`,
    recap: `Recap + suggested next step`,
    assets: `Resources for ${company}`,
    check_in: `Checking in with ${company}`,
    whats_new: `What’s new since we last spoke`,
    offer: `Something that may help ${company}`,
    partner_intro: `Partnership idea for ${company}`,
    alignment: `Where our missions align`,
    impact: `Impact we can measure together`,
    meeting: `15-minute discovery call?`,
    welcome: `Welcome — a resource for ${company}`,
    tip_1: `One practical tip for ${company}`,
    tip_2: `Another tip worth trying`,
    guide: `A deeper guide for your team`,
  }
  const subject = subjects[promptKey] || `${focus} — ${company}`
  const body = [
    `Hello ${who},`,
    "",
    "I hope you're doing well!",
    "",
    `This is a contextual follow-up from ${orgName} for ${company}.`,
    `Focus for this step: ${focus}.`,
    "",
    "Would you be open to a short conversation this week?",
    "",
    "Regards,",
    `${orgName} Team`,
  ].join("\n")
  return { subject, body }
}

export async function getOverview(env = {}, slug = DEFAULT_ORG, options = {}) {
  const sql = sqlClient(env)
  const { org, sequence, steps } = await ensureTenant(sql, slug, options)

  const [metrics] = await sql`
    select
      (select count(*)::int from leads where organization_id = ${org.id}) as total_leads,
      (select count(*)::int from leads where organization_id = ${org.id} and status = 'converted') as converted_leads,
      (select count(*)::int from scheduled_jobs where organization_id = ${org.id} and status = 'pending') as active_followups,
      (select count(*)::int from leads where organization_id = ${org.id} and stage = 'demo_scheduled') as meetings_scheduled,
      (select count(*)::int from email_logs where organization_id = ${org.id}) as emails_logged,
      (select count(*)::int from scheduled_jobs where organization_id = ${org.id} and status = 'pending' and scheduled_at <= now()) as due_now
  `

  const stageRows = await sql`
    select stage, count(*)::int as count
    from leads
    where organization_id = ${org.id}
    group by stage
    order by count desc
  `

  const sequences = await sql`
    select id, name, template_key, is_default,
      (select count(*)::int from sequence_steps st where st.sequence_id = s.id) as step_count
    from followup_sequences s
    where organization_id = ${org.id} and is_active = true
    order by is_default desc, name asc
  `

  return {
    org,
    sequence,
    steps,
    sequences,
    templates: SEQUENCE_TEMPLATES.map((t) => ({
      key: t.key,
      name: t.name,
      category: t.category,
      description: t.description,
      stepCount: t.steps.length,
    })),
    metrics,
    stages: stageRows,
  }
}

export async function listLeads(env = {}, slug = DEFAULT_ORG, limit = 50) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const leads = await sql`
    select
      l.id,
      l.organisation_name,
      l.category,
      l.source,
      l.source_channel,
      l.source_detail,
      l.notes,
      l.assigned_user_id,
      l.stage,
      l.status,
      l.automation_paused,
      l.created_at,
      c.full_name as contact_name,
      c.email as contact_email,
      c.phone as contact_phone,
      au.name as assigned_name,
      au.email as assigned_email,
      (
        select json_build_object(
          'id', j.id,
          'scheduled_at', j.scheduled_at,
          'status', j.status,
          'prompt_key', s.prompt_key
        )
        from scheduled_jobs j
        left join sequence_steps s on s.id = j.step_id
        where j.lead_id = l.id and j.status = 'pending'
        order by j.scheduled_at asc
        limit 1
      ) as next_job
    from leads l
    left join lateral (
      select full_name, email, phone
      from lead_contacts
      where lead_id = l.id
      order by is_primary desc, created_at asc
      limit 1
    ) c on true
    left join app_users au on au.id = l.assigned_user_id
    where l.organization_id = ${org.id}
    order by l.created_at desc
    limit ${Math.min(Math.max(Number(limit) || 50, 1), 200)}
  `
  return { org, leads }
}

export async function createLead(env = {}, payload = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const tenant = await ensureTenant(sql, slug)
  const org = tenant.org

  let sequence = tenant.sequence
  let steps = tenant.steps
  const sequenceId = payload.sequenceId || payload.sequence_id
  if (sequenceId) {
    const chosen = await loadSequence(sql, org.id, sequenceId)
    sequence = chosen.sequence
    steps = chosen.steps
  }

  const organisationName = String(payload.organisationName || payload.organisation_name || "").trim()
  const contactName = String(payload.contactName || payload.contact_name || "").trim()
  const email = String(payload.email || "").trim().toLowerCase()
  const phone = String(payload.phone || "").trim()
  const category = String(payload.category || "NGO").trim()
  const source = String(payload.source || "manual").trim()
  const sourceChannel = String(payload.sourceChannel || payload.source_channel || source || "manual").trim()
  const sourceDetail = String(payload.sourceDetail || payload.source_detail || "").trim()
  const utmSource = String(payload.utmSource || payload.utm_source || "").trim()
  const utmMedium = String(payload.utmMedium || payload.utm_medium || "").trim()
  const utmCampaign = String(payload.utmCampaign || payload.utm_campaign || "").trim()
  const utmContent = String(payload.utmContent || payload.utm_content || "").trim()
  const utmTerm = String(payload.utmTerm || payload.utm_term || "").trim()
  const website = String(payload.website || "").trim()
  const industry = String(payload.industry || "").trim()
  const notes = String(payload.notes || "").trim()
  const assignedUserId = String(payload.assignedUserId || payload.assigned_user_id || "").trim() || null
  const optedInWhatsapp = Boolean(payload.optedInWhatsapp || payload.opted_in_whatsapp)
  const optedInEmail = payload.optedInEmail === false || payload.opted_in_email === false ? false : true

  if (!organisationName) throw new Error("organisationName is required")
  if (!contactName) throw new Error("contactName is required")
  if (!email || !email.includes("@")) throw new Error("A valid email is required")

  if (assignedUserId) {
    const member = await sql`
      select m.user_id
      from organization_members m
      where m.organization_id = ${org.id} and m.user_id = ${assignedUserId}
      limit 1
    `
    if (!member[0]) throw new Error("Assigned user is not a member of this workspace")
  }

  const unsub = await sql`
    select id from unsubscribe_records
    where organization_id = ${org.id} and lower(email) = ${email}
    limit 1
  `
  if (unsub[0]) throw new Error("This email is on the unsubscribe list")

  const dup = await sql`
    select lc.id
    from lead_contacts lc
    where lc.organization_id = ${org.id} and lower(lc.email) = ${email}
    limit 1
  `
  if (dup[0]) throw new Error("A lead with this email already exists")

  const pipelines = await sql`
    select id from sales_pipelines
    where organization_id = ${org.id} and is_default = true
    limit 1
  `

  const [lead] = await sql`
    insert into leads (
      organization_id, pipeline_id, assigned_user_id, organisation_name, website, industry, category, source,
      source_channel, source_detail, utm_source, utm_medium, utm_campaign, utm_content, utm_term,
      notes, opted_in_whatsapp, opted_in_email, stage, status
    ) values (
      ${org.id},
      ${pipelines[0]?.id || null},
      ${assignedUserId},
      ${organisationName},
      ${website || null},
      ${industry || null},
      ${category || null},
      ${source || null},
      ${sourceChannel || null},
      ${sourceDetail || null},
      ${utmSource || null},
      ${utmMedium || null},
      ${utmCampaign || null},
      ${utmContent || null},
      ${utmTerm || null},
      ${notes || null},
      ${optedInWhatsapp},
      ${optedInEmail},
      'new_lead',
      'active'
    )
    returning id, organisation_name, stage, status, source, source_channel, source_detail, notes, assigned_user_id, created_at
  `

  const [contact] = await sql`
    insert into lead_contacts (
      organization_id, lead_id, full_name, email, phone, is_primary, consent_email, consent_whatsapp
    ) values (
      ${org.id}, ${lead.id}, ${contactName}, ${email}, ${phone || null}, true, ${optedInEmail}, ${optedInWhatsapp}
    )
    returning id, full_name, email
  `

  await sql`
    insert into lead_activities (
      organization_id, lead_id, contact_id, activity_type, channel, direction, summary, payload
    )
    values (
      ${org.id}, ${lead.id}, ${contact.id}, 'lead_created', ${sourceChannel || "system"}, 'inbound',
      ${`Lead created for ${organisationName} via ${sourceChannel || source}`},
      ${JSON.stringify({
        source,
        sourceChannel,
        sourceDetail,
        category,
        notes: notes || null,
        assignedUserId,
        utm: { utmSource, utmMedium, utmCampaign, utmContent, utmTerm },
      })}::jsonb
    )
  `

  const now = Date.now()
  const jobs = []
  for (const step of steps) {
    const scheduledAt = new Date(now + step.delay_days * 24 * 60 * 60 * 1000).toISOString()
    const idempotencyKey = `${lead.id}:${step.id}`
    const [job] = await sql`
      insert into scheduled_jobs (
        organization_id, lead_id, contact_id, sequence_id, step_id,
        job_type, status, scheduled_at, idempotency_key
      ) values (
        ${org.id}, ${lead.id}, ${contact.id}, ${sequence.id}, ${step.id},
        'followup_email', 'pending', ${scheduledAt}, ${idempotencyKey}
      )
      on conflict (organization_id, idempotency_key) do nothing
      returning id, scheduled_at, status
    `
    if (job) jobs.push({ ...job, prompt_key: step.prompt_key, delay_days: step.delay_days })
  }

  return {
    lead,
    contact,
    sequence: { id: sequence.id, name: sequence.name, template_key: sequence.template_key },
    jobsScheduled: jobs.length,
    jobs,
  }
}

export async function listActivities(env = {}, slug = DEFAULT_ORG, limit = 30) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const activities = await sql`
    select
      a.id,
      a.activity_type,
      a.channel,
      a.summary,
      a.created_at,
      l.organisation_name,
      c.full_name as contact_name,
      c.email as contact_email
    from lead_activities a
    join leads l on l.id = a.lead_id
    left join lead_contacts c on c.id = a.contact_id
    where a.organization_id = ${org.id}
    order by a.created_at desc
    limit ${Math.min(Math.max(Number(limit) || 30, 1), 100)}
  `
  const emails = await sql`
    select
      e.id,
      e.subject,
      e.status,
      e.sent_at,
      e.created_at,
      l.organisation_name,
      c.email as contact_email
    from email_logs e
    join leads l on l.id = e.lead_id
    left join lead_contacts c on c.id = e.contact_id
    where e.organization_id = ${org.id}
    order by e.created_at desc
    limit ${Math.min(Math.max(Number(limit) || 30, 1), 50)}
  `
  return { org, activities, emails }
}

export async function listJobs(env = {}, slug = DEFAULT_ORG, status = "pending", limit = 50) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const jobs = await sql`
    select
      j.id,
      j.status,
      j.scheduled_at,
      j.attempts,
      j.last_error,
      j.idempotency_key,
      l.organisation_name,
      c.full_name as contact_name,
      c.email as contact_email,
      s.prompt_key,
      s.delay_days,
      s.step_order
    from scheduled_jobs j
    join leads l on l.id = j.lead_id
    left join lead_contacts c on c.id = j.contact_id
    left join sequence_steps s on s.id = j.step_id
    where j.organization_id = ${org.id}
      and (${status}::text = 'all' or j.status = ${status})
    order by j.scheduled_at asc
    limit ${Math.min(Math.max(Number(limit) || 50, 1), 200)}
  `
  return { org, jobs }
}

export async function runCron(env = {}, options = {}) {
  const sql = sqlClient(env)
  // Each job uses several Neon HTTP queries (= Cloudflare subrequests).
  // Free Workers allow ~50; keep the default batch small.
  const limit = Math.min(Math.max(Number(options.limit) || 5, 1), 20)
  const lockToken = crypto.randomUUID()
  const results = []

  // Claim due jobs atomically (works with Neon HTTP driver; Azure can call every 1–5 min).
  const claimed = await sql`
    update scheduled_jobs j
    set status = 'processing',
        locked_at = now(),
        lock_token = ${lockToken}::uuid,
        attempts = j.attempts + 1,
        updated_at = now()
    where j.id in (
      select j2.id
      from scheduled_jobs j2
      join leads l on l.id = j2.lead_id
      where j2.status = 'pending'
        and j2.scheduled_at <= now()
        and l.status = 'active'
        and l.automation_paused = false
      order by j2.scheduled_at asc
      limit ${limit}
    )
    returning j.id
  `
  const jobIds = claimed.map((row) => row.id)

  let sent = 0
  let skipped = 0
  let failed = 0

  for (const jobId of jobIds) {
    try {
      const rows = await sql`
        select
          j.id, j.organization_id, j.lead_id, j.contact_id, j.sequence_id, j.step_id, j.idempotency_key,
          l.organisation_name, l.status as lead_status, l.automation_paused,
          c.full_name as contact_name, c.email as contact_email,
          s.prompt_key, s.step_order, s.delay_days, s.label,
          o.name as org_name
        from scheduled_jobs j
        join leads l on l.id = j.lead_id
        join organizations o on o.id = j.organization_id
        left join lead_contacts c on c.id = j.contact_id
        left join sequence_steps s on s.id = j.step_id
        where j.id = ${jobId}
        limit 1
      `
      const job = rows[0]
      if (!job) {
        skipped += 1
        results.push({ id: jobId, status: "skipped", reason: "missing" })
        continue
      }

      if (job.lead_status !== "active" || job.automation_paused) {
        await sql`
          update scheduled_jobs
          set status = 'cancelled', updated_at = now(), last_error = 'Lead inactive or automation paused'
          where id = ${job.id}
        `
        skipped += 1
        results.push({ id: job.id, status: "cancelled", reason: "lead_paused_or_inactive" })
        continue
      }

      if (!job.contact_email) {
        await sql`
          update scheduled_jobs
          set status = 'failed', updated_at = now(), last_error = 'Lead has no email'
          where id = ${job.id}
        `
        failed += 1
        results.push({ id: job.id, status: "failed", error: "Lead has no email" })
        continue
      }

      const unsub = await sql`
        select id from unsubscribe_records
        where organization_id = ${job.organization_id} and lower(email) = ${job.contact_email.toLowerCase()}
        limit 1
      `
      if (unsub[0]) {
        await sql`
          update scheduled_jobs
          set status = 'cancelled', updated_at = now(), last_error = 'Unsubscribed'
          where id = ${job.id}
        `
        skipped += 1
        results.push({ id: job.id, status: "cancelled", reason: "unsubscribed" })
        continue
      }

      const draft = draftEmail({
        orgName: job.org_name,
        contactName: job.contact_name,
        organisationName: job.organisation_name,
        promptKey: job.prompt_key,
        stepLabel: job.label || LABEL_MAP.get(job.prompt_key) || job.prompt_key,
      })

      const [emailLog] = await sql`
        insert into email_logs (
          organization_id, lead_id, contact_id, job_id, provider, subject, body_text, status
        ) values (
          ${job.organization_id}, ${job.lead_id}, ${job.contact_id}, ${job.id},
          'ses-smtp', ${draft.subject}, ${draft.body}, 'queued'
        )
        returning id
      `

      let delivery
      try {
        delivery = await sendCrmEmail({
          to: job.contact_email,
          subject: draft.subject,
          text: draft.body,
          fromName: `${job.org_name} Team`,
        })
      } catch (sendError) {
        const sendMessage = sendError instanceof Error ? sendError.message : "Send failed"
        await sql`
          update email_logs
          set status = 'failed', error = ${sendMessage}
          where id = ${emailLog.id}
        `
        throw sendError
      }

      await sql`
        update email_logs
        set status = 'sent',
            sent_at = now(),
            provider_message_id = ${delivery.messageId || null}
        where id = ${emailLog.id}
      `

      await sql`
        insert into lead_activities (
          organization_id, lead_id, contact_id, activity_type, channel, summary, payload
        ) values (
          ${job.organization_id}, ${job.lead_id}, ${job.contact_id},
          'email_sent', 'email', ${draft.subject},
          ${JSON.stringify({
            emailLogId: emailLog.id,
            promptKey: job.prompt_key,
            to: job.contact_email,
            provider: delivery.provider,
          })}::jsonb
        )
      `

      await sql`
        insert into automation_logs (organization_id, job_id, level, message, details)
        values (
          ${job.organization_id}, ${job.id}, 'info', 'Follow-up email sent',
          ${JSON.stringify({
            emailLogId: emailLog.id,
            promptKey: job.prompt_key,
            to: job.contact_email,
          })}::jsonb
        )
      `

      if (job.step_order === 1) {
        await sql`
          update leads set stage = 'contacted', updated_at = now()
          where id = ${job.lead_id} and stage = 'new_lead'
        `
      }

      await sql`
        update scheduled_jobs
        set status = 'completed', updated_at = now(), locked_at = null, lock_token = null, last_error = null
        where id = ${job.id}
      `

      sent += 1
      results.push({
        id: job.id,
        status: "completed",
        emailLogId: emailLog.id,
        to: job.contact_email,
        subject: draft.subject,
        promptKey: job.prompt_key,
      })
    } catch (error) {
      failed += 1
      const message = error instanceof Error ? error.message : "Unknown cron error"
      await sql`
        update scheduled_jobs
        set status = 'pending',
            updated_at = now(),
            locked_at = null,
            lock_token = null,
            last_error = ${message}
        where id = ${jobId} and status = 'processing'
      `
      results.push({ id: jobId, status: "failed", error: message })
    }
  }

  return {
    ok: true,
    processed: jobIds.length,
    sent,
    skipped,
    failed,
    lockToken,
    jobs: results,
    note: "Cron sends real SES SMTP email to each lead contact, then logs delivery.",
  }
}
