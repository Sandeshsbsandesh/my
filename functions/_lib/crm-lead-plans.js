import { sqlClient } from "./crm-db.js"
import { resolveOrg } from "./crm-service.js"

function mapPlan(row) {
  const plan = row.plan_json && typeof row.plan_json === "object" ? row.plan_json : {}
  return {
    id: row.id,
    leadId: row.lead_id,
    title: row.title,
    summary: row.summary || plan.summary || "",
    scheduleNote: row.schedule_note || plan.scheduleNote || "",
    sendTime: row.send_time || plan.sendTime || "",
    timezoneHint: row.timezone_hint || plan.timezoneHint || "IST",
    nextAction: row.next_action || plan.nextAction || "",
    sequenceName: row.sequence_name || "",
    sequenceId: row.sequence_id || "",
    source: row.source || "",
    status: row.status || "saved",
    plan: {
      summary: plan.summary || row.summary || "",
      scheduleNote: plan.scheduleNote || row.schedule_note || "",
      sendTime: plan.sendTime || row.send_time || "10:30",
      timezoneHint: plan.timezoneHint || row.timezone_hint || "IST",
      nextAction: plan.nextAction || row.next_action || "",
      steps: Array.isArray(plan.steps) ? plan.steps : [],
    },
    lead: {
      id: row.lead_id,
      organisation_name: row.organisation_name || "",
      contact_name: row.contact_name || "",
      stream_name: row.stream_name || "All streams",
      stage: row.stage || "",
      status: row.lead_status || "",
    },
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export async function listLeadPlans(env = {}, slug, orgHint = null, { leadId = "" } = {}) {
  const sql = sqlClient(env)
  const org = orgHint?.id ? orgHint : await resolveOrg(sql, slug)
  const lid = String(leadId || "").trim()
  const rows = lid
    ? await sql`
        select
          p.*,
          l.organisation_name,
          l.stage,
          l.status as lead_status,
          c.full_name as contact_name,
          st.name as stream_name
        from lead_outreach_plans p
        join leads l on l.id = p.lead_id
        left join org_streams st on st.id = l.stream_id
        left join lateral (
          select full_name from lead_contacts
          where lead_id = l.id
          order by is_primary desc, created_at asc
          limit 1
        ) c on true
        where p.organization_id = ${org.id} and p.lead_id = ${lid}
        order by p.updated_at desc
        limit 100
      `
    : await sql`
        select
          p.*,
          l.organisation_name,
          l.stage,
          l.status as lead_status,
          c.full_name as contact_name,
          st.name as stream_name
        from lead_outreach_plans p
        join leads l on l.id = p.lead_id
        left join org_streams st on st.id = l.stream_id
        left join lateral (
          select full_name from lead_contacts
          where lead_id = l.id
          order by is_primary desc, created_at asc
          limit 1
        ) c on true
        where p.organization_id = ${org.id}
        order by p.updated_at desc
        limit 100
      `

  const plans = rows.map(mapPlan)
  const chart = {
    total: plans.length,
    byStatus: {},
    byChannel: {},
    stepDays: {},
  }
  for (const p of plans) {
    chart.byStatus[p.status] = (chart.byStatus[p.status] || 0) + 1
    for (const step of p.plan.steps || []) {
      const ch = String(step.channel || "email").toLowerCase()
      chart.byChannel[ch] = (chart.byChannel[ch] || 0) + 1
      const day = `D${Number(step.day) || 0}`
      chart.stepDays[day] = (chart.stepDays[day] || 0) + 1
    }
  }
  return { plans, chart }
}

export async function getLeadPlan(env = {}, planId, slug, orgHint = null) {
  const sql = sqlClient(env)
  const org = orgHint?.id ? orgHint : await resolveOrg(sql, slug)
  const id = String(planId || "").trim()
  if (!id) throw new Error("plan id required")
  const rows = await sql`
    select
      p.*,
      l.organisation_name,
      l.stage,
      l.status as lead_status,
      c.full_name as contact_name,
      st.name as stream_name
    from lead_outreach_plans p
    join leads l on l.id = p.lead_id
    left join org_streams st on st.id = l.stream_id
    left join lateral (
      select full_name from lead_contacts
      where lead_id = l.id
      order by is_primary desc, created_at asc
      limit 1
    ) c on true
    where p.organization_id = ${org.id} and p.id = ${id}
    limit 1
  `
  if (!rows[0]) {
    const err = new Error("Plan not found")
    err.status = 404
    throw err
  }
  return { plan: mapPlan(rows[0]) }
}

export async function saveLeadPlan(env = {}, payload = {}, slug, orgHint = null) {
  const sql = sqlClient(env)
  const org = orgHint?.id ? orgHint : await resolveOrg(sql, slug)
  const leadId = String(payload.leadId || payload.lead_id || "").trim()
  if (!leadId) throw new Error("lead id required")

  const leadRows = await sql`
    select id, organisation_name from leads
    where organization_id = ${org.id} and id = ${leadId}
    limit 1
  `
  if (!leadRows[0]) throw new Error("Lead not found")

  const plan = payload.plan && typeof payload.plan === "object" ? payload.plan : {}
  const steps = Array.isArray(plan.steps) ? plan.steps : []
  if (!steps.length) throw new Error("Plan steps required")

  const title =
    String(payload.title || "").trim() ||
    `${leadRows[0].organisation_name || "Lead"} outreach plan`

  const planJson = {
    summary: String(plan.summary || "").slice(0, 400),
    scheduleNote: String(plan.scheduleNote || "").slice(0, 300),
    sendTime: String(plan.sendTime || "10:30").slice(0, 16),
    timezoneHint: String(plan.timezoneHint || "IST").slice(0, 40),
    nextAction: String(plan.nextAction || "").slice(0, 200),
    steps: steps.slice(0, 12).map((s) => ({
      day: Number(s.day) || 0,
      title: String(s.title || "").slice(0, 80),
      channel: String(s.channel || "email").slice(0, 24),
      subject: String(s.subject || "").slice(0, 120),
      body: String(s.body || "").slice(0, 500),
    })),
  }

  const rows = await sql`
    insert into lead_outreach_plans (
      organization_id, lead_id, title, summary, schedule_note, send_time,
      timezone_hint, next_action, sequence_name, source, status, plan_json
    ) values (
      ${org.id},
      ${leadId},
      ${title.slice(0, 160)},
      ${planJson.summary || null},
      ${planJson.scheduleNote || null},
      ${planJson.sendTime || null},
      ${planJson.timezoneHint || null},
      ${planJson.nextAction || null},
      ${String(payload.sequenceName || "").slice(0, 120) || null},
      ${String(payload.source || "").slice(0, 40) || null},
      ${String(payload.status || "saved").slice(0, 24)},
      ${JSON.stringify(planJson)}::jsonb
    )
    returning id
  `

  return getLeadPlan(env, rows[0].id, slug, org)
}

export async function updateLeadPlan(env = {}, planId, payload = {}, slug, orgHint = null) {
  const sql = sqlClient(env)
  const org = orgHint?.id ? orgHint : await resolveOrg(sql, slug)
  const id = String(planId || "").trim()
  if (!id) throw new Error("plan id required")

  const existing = await sql`
    select id, status, sequence_id, sequence_name from lead_outreach_plans
    where organization_id = ${org.id} and id = ${id}
    limit 1
  `
  if (!existing[0]) {
    const err = new Error("Plan not found")
    err.status = 404
    throw err
  }

  const row = existing[0]
  const nextStatus =
    payload.status != null ? String(payload.status).slice(0, 24) : row.status
  const nextSequenceId =
    payload.sequenceId || payload.sequence_id
      ? String(payload.sequenceId || payload.sequence_id).trim()
      : row.sequence_id
  const nextSequenceName =
    payload.sequenceName != null || payload.sequence_name != null
      ? String(payload.sequenceName || payload.sequence_name || "").slice(0, 120) || null
      : row.sequence_name

  await sql`
    update lead_outreach_plans
    set
      status = ${nextStatus},
      sequence_id = ${nextSequenceId || null},
      sequence_name = ${nextSequenceName},
      updated_at = now()
    where organization_id = ${org.id} and id = ${id}
  `

  return getLeadPlan(env, id, slug, org)
}

export async function setLeadPreferredSequence(env = {}, leadId, sequenceId, slug, orgHint = null) {
  const sql = sqlClient(env)
  const org = orgHint?.id ? orgHint : await resolveOrg(sql, slug)
  const lid = String(leadId || "").trim()
  const sid = String(sequenceId || "").trim()
  if (!lid) throw new Error("lead id required")
  if (!sid) throw new Error("sequence id required")

  const leadRows = await sql`
    select l.id, c.id as contact_id
    from leads l
    left join lateral (
      select id from lead_contacts
      where lead_id = l.id
      order by is_primary desc, created_at asc
      limit 1
    ) c on true
    where l.organization_id = ${org.id} and l.id = ${lid}
    limit 1
  `
  if (!leadRows[0]) throw new Error("Lead not found")

  const seq = await sql`
    select id, name, is_default from followup_sequences
    where organization_id = ${org.id} and id = ${sid} and is_active = true
    limit 1
  `
  if (!seq[0]) throw new Error("Sequence not found")

  // Lead-only preference — never flip the workspace default sequence.
  await sql`
    update leads
    set
      custom_fields = coalesce(custom_fields, '{}'::jsonb) || ${JSON.stringify({
        preferred_sequence_id: sid,
        preferred_sequence_name: seq[0].name,
      })}::jsonb,
      updated_at = now()
    where organization_id = ${org.id} and id = ${lid}
  `

  const steps = await sql`
    select id, step_order, delay_days, prompt_key, action_type, label
    from sequence_steps
    where sequence_id = ${sid}
    order by step_order asc
  `

  // Move this lead onto the plan sequence; leave other leads' jobs untouched.
  await sql`
    update scheduled_jobs
    set status = 'cancelled', updated_at = now()
    where organization_id = ${org.id}
      and lead_id = ${lid}
      and status = 'pending'
  `

  const jobs = []
  const now = Date.now()
  let cumulativeDays = 0
  for (const step of steps) {
    cumulativeDays += Number(step.delay_days) || 0
    const scheduledAt = new Date(now + cumulativeDays * 24 * 60 * 60 * 1000).toISOString()
    const idempotencyKey = `${lid}:${sid}:${step.id}`
    const [job] = await sql`
      insert into scheduled_jobs (
        organization_id, lead_id, contact_id, sequence_id, step_id,
        job_type, status, scheduled_at, idempotency_key
      ) values (
        ${org.id}, ${lid}, ${leadRows[0].contact_id || null}, ${sid}, ${step.id},
        'followup_email', 'pending', ${scheduledAt}, ${idempotencyKey}
      )
      on conflict (organization_id, idempotency_key) do update set
        status = 'pending',
        scheduled_at = excluded.scheduled_at,
        sequence_id = excluded.sequence_id,
        step_id = excluded.step_id,
        updated_at = now()
      returning id, scheduled_at, status
    `
    if (job) jobs.push(job)
  }

  return {
    ok: true,
    leadId: lid,
    sequenceId: sid,
    sequenceName: seq[0].name,
    workspaceDefaultUnchanged: true,
    jobsScheduled: jobs.length,
  }
}

export async function deleteLeadPlan(env = {}, planId, slug, orgHint = null) {
  const sql = sqlClient(env)
  const org = orgHint?.id ? orgHint : await resolveOrg(sql, slug)
  const id = String(planId || "").trim()
  if (!id) throw new Error("plan id required")
  const rows = await sql`
    delete from lead_outreach_plans
    where organization_id = ${org.id} and id = ${id}
    returning id
  `
  if (!rows[0]) throw new Error("Plan not found")
  return { ok: true, id }
}
