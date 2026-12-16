import { sqlClient } from "./crm-db.js"
import { openaiChat } from "./crm-openai.js"
import { ensureTenant, getLead, resolveOrg } from "./crm-service.js"

function daysFromQuestion(question) {
  const match = String(question || "").match(/(\d+)\s*(day|days|d)\b/i)
  if (match) return Math.min(Math.max(Number(match[1]) || 10, 1), 90)
  if (/week/i.test(question)) return 7
  if (/month/i.test(question)) return 30
  return 10
}

function wants(question, patterns) {
  return patterns.some((re) => re.test(question))
}

async function loadAskContext(sql, orgId, question) {
  const q = String(question || "").trim()
  const days = daysFromQuestion(q)
  const quiet = wants(q, [/replied|reply|silent|quiet|no response|haven't|havent|not respond/i])
  const dueFocus = wants(q, [/due|approve|draft|follow-?up|send now|urgent/i])
  const streamFocus = wants(q, [/stream|service|website|marketing|erp|pitch/i])
  const searchTerms = q
    .replace(/[^\w\s@.+-]/g, " ")
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 3 && !/^(which|what|who|when|where|have|hasn't|havent|dont|doesn't|with|from|their|about|leads?|ngos?|show|list|many|much)$/i.test(t))
    .slice(0, 4)

  const [metrics, due, streams, recent] = await Promise.all([
    sql`
      select
        (select count(*)::int from leads where organization_id = ${orgId}) as leads,
        (select count(*)::int from scheduled_jobs where organization_id = ${orgId} and status = 'pending') as followups,
        (select count(*)::int from scheduled_jobs where organization_id = ${orgId} and status = 'pending' and scheduled_at <= now()) as due,
        (select count(*)::int from leads where organization_id = ${orgId} and stage = 'demo_scheduled') as meetings,
        (select count(*)::int from email_logs where organization_id = ${orgId} and created_at >= now() - interval '1 day') as sent_1d
    `,
    sql`
      select
        l.id,
        left(coalesce(l.organisation_name, ''), 40) as org,
        left(coalesce(c.full_name, ''), 30) as contact,
        coalesce(s.prompt_key, 'followup') as step,
        j.scheduled_at
      from scheduled_jobs j
      join leads l on l.id = j.lead_id
      left join sequence_steps s on s.id = j.step_id
      left join lateral (
        select full_name from lead_contacts
        where lead_id = l.id
        order by is_primary desc, created_at asc
        limit 1
      ) c on true
      where j.organization_id = ${orgId} and j.status = 'pending'
      order by j.scheduled_at asc
      limit ${dueFocus ? 12 : 5}
    `,
    sql`
      select
        st.name,
        left(coalesce(st.description, ''), 100) as description,
        count(l.id)::int as leads
      from org_streams st
      left join leads l on l.stream_id = st.id and l.organization_id = ${orgId}
      where st.organization_id = ${orgId} and st.is_active = true
      group by st.id, st.name, st.description
      order by leads desc, st.name asc
      limit 12
    `,
    sql`
      select left(coalesce(a.summary, a.activity_type, ''), 70) as line, a.created_at
      from lead_activities a
      where a.organization_id = ${orgId}
      order by a.created_at desc
      limit 6
    `,
  ])

  let leads = []
  if (quiet) {
    leads = await sql`
      select
        l.id,
        left(coalesce(l.organisation_name, ''), 40) as org,
        left(coalesce(c.full_name, ''), 30) as contact,
        left(coalesce(c.email, ''), 40) as email,
        left(coalesce(st.name, 'all'), 24) as stream,
        l.stage,
        l.status,
        (
          select max(a.created_at)
          from lead_activities a
          where a.lead_id = l.id and a.activity_type = 'email_sent'
        ) as last_sent_at
      from leads l
      left join org_streams st on st.id = l.stream_id
      left join lateral (
        select full_name, email from lead_contacts
        where lead_id = l.id
        order by is_primary desc, created_at asc
        limit 1
      ) c on true
      where l.organization_id = ${orgId}
        and (
          not exists (
            select 1 from lead_activities a
            where a.lead_id = l.id and a.activity_type in ('email_reply', 'reply', 'inbound')
              and a.created_at >= now() - make_interval(days => ${days})
          )
        )
        and (
          exists (
            select 1 from lead_activities a
            where a.lead_id = l.id and a.activity_type = 'email_sent'
              and a.created_at <= now() - make_interval(days => ${days})
          )
          or l.created_at <= now() - make_interval(days => ${days})
        )
      order by last_sent_at asc nulls first, l.created_at asc
      limit 15
    `
  } else if (searchTerms.length) {
    const like = `%${searchTerms[0]}%`
    leads = await sql`
      select
        l.id,
        left(coalesce(l.organisation_name, ''), 40) as org,
        left(coalesce(c.full_name, ''), 30) as contact,
        left(coalesce(c.email, ''), 40) as email,
        left(coalesce(st.name, 'all'), 24) as stream,
        l.stage,
        l.status,
        l.created_at
      from leads l
      left join org_streams st on st.id = l.stream_id
      left join lateral (
        select full_name, email from lead_contacts
        where lead_id = l.id
        order by is_primary desc, created_at asc
        limit 1
      ) c on true
      where l.organization_id = ${orgId}
        and (
          l.organisation_name ilike ${like}
          or c.full_name ilike ${like}
          or c.email ilike ${like}
          or st.name ilike ${like}
          or l.notes ilike ${like}
          or l.category ilike ${like}
        )
      order by l.updated_at desc nulls last, l.created_at desc
      limit 15
    `
  } else {
    leads = await sql`
      select
        l.id,
        left(coalesce(l.organisation_name, ''), 40) as org,
        left(coalesce(c.full_name, ''), 30) as contact,
        left(coalesce(st.name, 'all'), 24) as stream,
        l.stage,
        l.status
      from leads l
      left join org_streams st on st.id = l.stream_id
      left join lateral (
        select full_name from lead_contacts
        where lead_id = l.id
        order by is_primary desc, created_at asc
        limit 1
      ) c on true
      where l.organization_id = ${orgId}
      order by l.updated_at desc nulls last, l.created_at desc
      limit ${streamFocus ? 12 : 8}
    `
  }

  const m = metrics[0] || {}
  return {
    q,
    days,
    metrics: {
      leads: Number(m.leads || 0),
      followups: Number(m.followups || 0),
      due: Number(m.due || 0),
      meetings: Number(m.meetings || 0),
      sent_1d: Number(m.sent_1d || 0),
    },
    streams: streams.map((s) => ({
      name: s.name,
      description: s.description || "",
      leads: Number(s.leads || 0),
    })),
    due: due.map((row) => ({
      org: row.org,
      contact: row.contact,
      step: row.step,
    })),
    leads: leads.map((row) => ({
      org: row.org,
      contact: row.contact,
      email: row.email || undefined,
      stream: row.stream,
      stage: row.stage,
      status: row.status,
    })),
    recent: recent.map((r) => r.line).filter(Boolean),
  }
}

function fallbackAskAnswer(question, context) {
  const m = context.metrics || {}
  const due = context.due || []
  const leads = context.leads || []
  const q = String(question || "").toLowerCase()

  if (/today|work|todo|to-?do|priority|urgent/i.test(q)) {
    if (due.length) {
      const first = due[0]
      return `Today: ${m.due || due.length} draft${(m.due || due.length) === 1 ? "" : "s"} due. Start with ${first.contact || first.org} (${first.step}). ${m.leads || 0} leads · ${m.followups || 0} follow-ups queued.`
    }
    return `Today looks clear — ${m.leads || 0} leads, ${m.followups || 0} follow-ups queued, nothing due right now. Add a lead or open Approvals when drafts appear.`
  }

  if (leads.length) {
    const names = leads
      .slice(0, 5)
      .map((l) => l.org || l.contact)
      .filter(Boolean)
      .join(", ")
    return `Found ${leads.length} match${leads.length === 1 ? "" : "es"}: ${names}. Desk: ${m.leads || 0} leads, ${m.due || 0} due.`
  }

  if (due.length) {
    return `${due.length} follow-up${due.length === 1 ? "" : "s"} waiting. Next: ${due[0].contact || due[0].org}.`
  }

  return `Desk snapshot: ${m.leads || 0} leads, ${m.followups || 0} follow-ups, ${m.due || 0} due. Ask about silent leads, a company name, or due drafts.`
}

export async function askAgent(env = {}, question, slug, orgHint = null) {
  const cleaned = String(question || "").trim().slice(0, 280)
  if (!cleaned) throw new Error("Ask a question first")

  const sql = sqlClient(env)
  const org = orgHint?.id ? orgHint : await resolveOrg(sql, slug)
  const context = await loadAskContext(sql, org.id, cleaned)

  // Tiny prompt + compact JSON context to keep input tokens low.
  const userPayload = JSON.stringify({
    ask: cleaned,
    desk: context.metrics,
    streams: context.streams,
    due: context.due,
    matches: context.leads,
    recent: context.recent,
  })

  let answer = ""
  let usage = { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 }
  let source = "rules"

  try {
    const result = await openaiChat(env, {
      system: [
        "You are an experienced Indian sales and marketing expert who works a sales desk in India.",
        "Speak simply, practically, and politely — like a senior Indian SDR/AE coaching a teammate.",
        "Use ONLY the facts JSON after this role. streams[] is the product catalogue (name + description).",
        "If a lead stream is missing or 'All streams', recommend the best stream from streams[] using lead notes/source.",
        "Be concrete: names, counts, next action. Max 60 words. Simple Indian English. No markdown.",
      ].join(" "),
      user: userPayload.slice(0, 2600),
      maxTokens: 512,
    })
    usage = result.usage
    if (result.text) {
      answer = result.text
      source = "openai"
    }
  } catch (error) {
    console.warn("ask agent openai failed", error instanceof Error ? error.message : error)
  }

  if (!answer) {
    answer = fallbackAskAnswer(cleaned, context)
    source = source === "openai" ? "rules_fallback" : "rules"
  }

  return {
    answer: answer.slice(0, 500),
    source,
    usage,
    context: {
      days: context.days,
      metrics: context.metrics,
      matchCount: context.leads.length,
      dueCount: context.due.length,
    },
  }
}

function normalizeLeadPlan(raw = {}, payload = {}) {
  const lead = payload.lead || {}
  const who = lead.contact || lead.org || "there"
  const orgName = lead.org || "your organisation"
  const workspaceStreams = payload.workspaceStreams || []
  const pitch = pitchLineFromStreams(lead.stream, workspaceStreams)
  const stepsIn = Array.isArray(raw.steps) ? raw.steps : []
  const sourceLeak =
    /\b(trade[-\s]?fair|pavilion|participant list|scraped|scraping|purchased list|source_detail|lead list)\b/i
  const steps = stepsIn.slice(0, 8).map((s, i) => {
    let body = String(s.body || s.content || "").slice(0, 450)
    let subject = String(s.subject || "").slice(0, 120)
    // If model still said "All streams", rewrite with real stream names.
    if (/all streams?/i.test(body) && workspaceStreams.length) {
      body = body.replace(/all streams?/gi, pitch)
    }
    // Strip internal source/scrape phrasing from client-facing copy.
    if (sourceLeak.test(body)) {
      body = body
        .replace(/I came across[^.]*\./gi, "Hope you are doing well.")
        .replace(/through the[^.]*trade[-\s]?fair[^.]*\./gi, "")
        .replace(/from (the )?India pavilion[^.]*\./gi, "")
        .replace(/\s{2,}/g, " ")
        .trim()
    }
    if (sourceLeak.test(subject)) {
      subject = `Namaste — quick note for ${orgName}`
    }
    return {
      day: Number.isFinite(Number(s.day)) ? Number(s.day) : i * 2,
      title: String(s.title || s.label || `Step ${i + 1}`).slice(0, 80),
      channel: String(s.channel || s.action || "email").slice(0, 24),
      subject,
      body,
    }
  })
  return {
    summary: String(raw.summary || "").slice(0, 240),
    scheduleNote: String(raw.scheduleNote || raw.schedule_note || "").slice(0, 200),
    sendTime: String(raw.sendTime || raw.send_time || "10:30").slice(0, 16),
    timezoneHint: String(raw.timezoneHint || raw.timezone_hint || "IST").slice(0, 60),
    nextAction: String(raw.nextAction || raw.next_action || "").slice(0, 160),
    steps:
      steps.length > 0
        ? steps
        : [
            {
              day: 0,
              title: "Simple introduction",
              channel: "email",
              subject: `Namaste — quick note for ${orgName}`,
              body: `Namaste ${who},\n\nHope you are doing well. I am writing regarding ${orgName}.\n\nWe can help with: ${pitch}.\n\nIf you are free for 10 minutes this week, I can explain.`,
            },
            {
              day: 2,
              title: "Gentle follow-up",
              channel: "email",
              subject: `Following up — ${orgName}`,
              body: `Hi ${who},\n\nJust checking if my earlier mail reached you. For ${orgName}, happy to walk through ${pitch} in a short call.`,
            },
            {
              day: 5,
              title: "Soft close",
              channel: "email",
              subject: "10 mins this week?",
              body: `Hi ${who},\n\nIf now is busy, no problem — please tell me a better time. Else I can keep a short slot this week for ${orgName}.`,
            },
          ],
  }
}

function pitchLineFromStreams(stream, workspaceStreams = []) {
  const named = String(stream || "").trim()
  const isAll = !named || /^all streams?$/i.test(named)
  const list = Array.isArray(workspaceStreams) ? workspaceStreams : []
  if (!isAll && named) {
    const hit = list.find((s) => String(s.name || "").toLowerCase() === named.toLowerCase())
    if (hit?.description) return `${hit.name} — ${String(hit.description).slice(0, 90)}`
    return named
  }
  // "All streams" = every active workspace stream (Website, Digital Marketing, AI Agent, ERP, etc.)
  if (list.length) {
    return list.map((s) => s.name).filter(Boolean).join(", ")
  }
  return "Website Service, Digital Marketing Service, AI sales Agent, and ERP / custom software"
}

function stepCopyFor(kind, { who, orgName, stream, notes, website, workspaceStreams }) {
  const pitch = pitchLineFromStreams(stream, workspaceStreams)
  // notes/website ok if useful; NEVER put scrape/source lists in client-facing copy
  const noteLine = notes ? `\n\nI noted: ${String(notes).slice(0, 70)}.` : ""
  const siteLine = website ? `\nAlso looked at ${website}.` : ""
  const key = String(kind || "").toLowerCase()

  if (/intro|warm|hello|first|day.?0|new_lead/.test(key)) {
    return {
      title: "Warm introduction",
      subject: `Namaste from Zebriyo — ${orgName}`,
      body: `Namaste ${who},\n\nHope you are doing well. I am reaching out to ${orgName}.\n\nWe can help with: ${pitch}.${siteLine}${noteLine}\n\nIf you are free for 10 minutes this week, I can share a simple next step.`,
    }
  }
  if (/context|follow|bump|nudge|day.?2|contacted/.test(key)) {
    return {
      title: "Context follow-up",
      subject: `Quick follow-up for ${orgName}`,
      body: `Hi ${who},\n\nJust following up on my earlier note for ${orgName}.\n\nFor your work around ${pitch}, a short call is often easier than long mails.\n\nShall I call you for 10 minutes, or is email better?`,
    }
  }
  if (/feature|product|demo|pitch|value|share/.test(key)) {
    return {
      title: "Share useful points",
      subject: `2 simple points for ${orgName}`,
      body: `Hi ${who},\n\nFor ${orgName}, on ${pitch}:\n1) Clear follow-ups without extra staff\n2) One place to see replies and next steps\n\nIf useful, I can show one short example on call.`,
    }
  }
  if (/peer|story|case|proof|success/.test(key)) {
    return {
      title: "Peer example",
      subject: `How a similar team works — ${orgName}`,
      body: `Namaste ${who},\n\nA team like ${orgName} reduced missed follow-ups with a simple reminder flow for ${pitch}.\n\nIf you want, I can map the same idea for you in 10 minutes.`,
    }
  }
  if (/demo|meeting|schedul|call/.test(key)) {
    return {
      title: "Short demo / call",
      subject: `10-min demo for ${orgName}?`,
      body: `Hi ${who},\n\nWould a 10-minute demo this week work for ${orgName}? I will show only what matters for ${pitch} — no long presentation.`,
    }
  }
  if (/final|last|close|breakup/.test(key)) {
    return {
      title: "Final polite check",
      subject: `Closing the loop — ${orgName}`,
      body: `Hi ${who},\n\nI will close this thread for now so I don’t disturb you. If ${orgName} wants help later with ${pitch}, just reply “interested” and I will reconnect.`,
    }
  }
  if (/nurture|later|park|recycle/.test(key)) {
    return {
      title: "Soft nurture",
      subject: `Keeping in touch — ${orgName}`,
      body: `Namaste ${who},\n\nNo rush from our side. Whenever ${orgName} is ready on ${pitch}, I am happy to help with a simple plan.\n\nWishing you a good week ahead.`,
    }
  }
  return {
    title: String(kind || "Follow-up").slice(0, 80),
    subject: `${String(kind || "Update")} — ${orgName}`,
    body: `Hi ${who},\n\nQuick update for ${orgName} regarding ${pitch}.${noteLine}\n\nPlease tell me if a short call this week is fine, or share a better time.`,
  }
}

function bodiesLookSame(steps) {
  if (!Array.isArray(steps) || steps.length < 2) return false
  const norms = steps.map((s) =>
    String(s.body || "")
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim(),
  )
  const first = norms[0]
  if (!first) return true
  const same = norms.filter((b) => b === first || (b.length > 40 && first.includes(b.slice(0, 40)))).length
  return same >= Math.ceil(norms.length * 0.7)
}

function fallbackLeadPlan(payload) {
  const lead = payload.lead || {}
  const seq = payload.sequence || {}
  const seqSteps = Array.isArray(payload.steps) ? payload.steps : []
  const who = lead.contact || lead.org || "there"
  const orgName = lead.org || "your organisation"
  const ctx = {
    who,
    orgName,
    stream: lead.stream || "All streams",
    notes: lead.notes || "",
    website: lead.website || "",
    workspaceStreams: payload.workspaceStreams || [],
  }
  let day = 0
  const steps =
    seqSteps.length > 0
      ? seqSteps.slice(0, 7).map((s) => {
          day += Number(s.delay_days || 0)
          const kind = s.label || s.key || s.action || "Follow-up"
          const copy = stepCopyFor(kind, ctx)
          return {
            day,
            title: copy.title,
            channel: String(s.action || "email"),
            subject: copy.subject,
            body: copy.body,
          }
        })
      : [
          { day: 0, ...stepCopyFor("intro", ctx), channel: "email" },
          { day: 2, ...stepCopyFor("follow", ctx), channel: "email" },
          { day: 5, ...stepCopyFor("feature", ctx), channel: "email" },
          { day: 8, ...stepCopyFor("demo", ctx), channel: "email" },
          { day: 12, ...stepCopyFor("final", ctx), channel: "email" },
        ]
  return normalizeLeadPlan(
    {
      summary: `Personal follow-up plan for ${orgName}${who !== orgName ? ` (${who})` : ""}${seq.name ? ` · ${seq.name}` : ""}.`,
      scheduleNote: "Send on weekdays around 10:30–11:30 IST. Avoid late night and Sundays if possible.",
      sendTime: "10:30",
      timezoneHint: "IST",
      nextAction: `Open Day 0 for ${who}, check the draft, then approve send.`,
      steps,
    },
    payload,
  )
}

function parseLeadPlanJson(text) {
  const raw = String(text || "").trim()
  if (!raw) return null
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i)
  const candidate = (fenced ? fenced[1] : raw).trim()
  const start = candidate.indexOf("{")
  const end = candidate.lastIndexOf("}")
  if (start < 0 || end <= start) return null
  try {
    return JSON.parse(candidate.slice(start, end + 1))
  } catch {
    return null
  }
}

/** Per-lead outreach plan: lead + stream + workspace sequence → flow/timings/content. */
export async function askLeadPlan(env = {}, leadId, slug, orgHint = null) {
  const id = String(leadId || "").trim()
  if (!id) throw new Error("lead id required")

  const sql = sqlClient(env)
  const org = orgHint?.id ? orgHint : await resolveOrg(sql, slug)
  const { lead } = await getLead(env, id, slug, org)

  const jobs = await sql`
    select j.sequence_id, j.scheduled_at, j.status, s.prompt_key, s.step_order
    from scheduled_jobs j
    left join sequence_steps s on s.id = j.step_id
    where j.organization_id = ${org.id} and j.lead_id = ${id}
    order by j.scheduled_at asc
    limit 8
  `

  const tenant = await ensureTenant(sql, slug)
  let sequence = tenant.sequence
  let steps = tenant.steps
  const preferredSeqId =
    lead?.custom_fields && typeof lead.custom_fields === "object"
      ? String(lead.custom_fields.preferred_sequence_id || "").trim()
      : ""
  const jobSeqId = jobs.find((j) => j.sequence_id)?.sequence_id
  const chosenSeqId = preferredSeqId || jobSeqId || ""
  if (chosenSeqId) {
    const rows = await sql`
      select id, name, description, template_key, is_default, is_active
      from followup_sequences
      where organization_id = ${org.id} and id = ${chosenSeqId}
      limit 1
    `
    if (rows[0]) {
      sequence = rows[0]
      steps = await sql`
        select step_order, delay_days, prompt_key, action_type, label
        from sequence_steps
        where sequence_id = ${rows[0].id}
        order by step_order asc
        limit 12
      `
    }
  } else {
    steps = (steps || []).slice(0, 12).map((s) => ({
      step_order: s.step_order,
      delay_days: s.delay_days,
      prompt_key: s.prompt_key,
      action_type: s.action_type,
      label: s.label,
    }))
  }

  const streamRows = await sql`
    select name, left(coalesce(description, ''), 120) as description
    from org_streams
    where organization_id = ${org.id} and is_active = true
    order by sort_order asc, name asc
    limit 12
  `
  const workspaceStreams = streamRows.map((s) => ({
    name: s.name,
    description: s.description || "",
  }))
  const leadStream = String(lead.stream_name || "").trim()
  const streamIsAll = !leadStream || /^all streams?$/i.test(leadStream)

  const payload = {
    ask: "Personalize outreach for THIS lead. If stream is All streams, pitch ALL workspaceStreams by name (include ERP / custom software, AI sales Agent, Website, Digital Marketing) — never say All streams.",
    role: "indian_sales_marketing_expert",
    lead: {
      org: String(lead.organisation_name || "").slice(0, 60),
      contact: String(lead.contact_name || "").slice(0, 40),
      email: String(lead.contact_email || "").slice(0, 60),
      phone: String(lead.contact_phone || "").slice(0, 24),
      stream: streamIsAll ? "All streams" : leadStream.slice(0, 40),
      streamIsAll,
      pitchAllStreams: streamIsAll,
      stage: lead.stage || "",
      status: lead.status || "",
      notes: String(lead.notes || "").slice(0, 160),
      website: String(lead.website || "").slice(0, 80),
      // source kept out of client payload on purpose (internal scrape/list metadata)
    },
    workspaceStreams,
    sequence: {
      name: sequence?.name || "",
      is_default: Boolean(sequence?.is_default),
    },
    steps: (steps || []).map((s) => ({
      order: s.step_order,
      delay_days: s.delay_days,
      action: s.action_type,
      key: s.prompt_key,
      label: s.label,
    })),
    jobs: jobs.map((j) => ({
      when: j.scheduled_at,
      status: j.status,
      step: j.prompt_key,
    })),
  }

  let plan = null
  let usage = { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 }
  let source = "rules"

  try {
    const result = await openaiChat(env, {
      system: [
        "First: you ARE an experienced Indian sales & marketing expert (Bengaluru/India desk). Think and write like that from message 1.",
        "Then use the facts JSON as your only feed — lead, workspaceStreams (full product list with descriptions), sequence, steps.",
        "CRITICAL for All streams: if lead.streamIsAll is true or stream is 'All streams', NEVER write the words 'All streams'. Instead name EVERY item in workspaceStreams (e.g. Website Service, Digital Marketing Service, AI sales Agent, ERP / custom software). Do not drop ERP or any stream.",
        "In intro, list all streams briefly. Later steps can go deeper on one stream each, still covering the full set across the sequence.",
        "NEVER mention lead.source / source_channel / source_detail / trade-fair lists / scraped / purchased lists in subject or body. That is internal only — client must not see how we found them.",
        "Personalize with org name, contact, website, notes, streams only. Each step body must be different.",
        "Simple Indian English, warm and polite. Namaste/Hi ok. No fancy English. IST timings.",
        "JSON ONLY:",
        '{"summary":"string","scheduleNote":"string","sendTime":"HH:MM","timezoneHint":"IST","nextAction":"string","steps":[{"day":0,"title":"string","channel":"email|whatsapp","subject":"string","body":"string"}]}',
        "3-7 steps. Unique subject+body each. Bodies under 55 simple words. No markdown.",
      ].join(" "),
      user: JSON.stringify(payload).slice(0, 2800),
      maxTokens: 1200,
    })
    usage = result.usage
    const parsed = parseLeadPlanJson(result.text)
    if (parsed) {
      const normalized = normalizeLeadPlan(parsed, payload)
      // If the model returned near-duplicate bodies, replace with varied fallback copy.
      plan = bodiesLookSame(normalized.steps) ? fallbackLeadPlan(payload) : normalized
      source = bodiesLookSame(normalized.steps) ? "rules_deduped" : "openai"
    }
  } catch (error) {
    console.warn("ask lead plan openai failed", error instanceof Error ? error.message : error)
  }

  if (!plan) {
    plan = fallbackLeadPlan(payload)
    source = source === "openai" ? "rules_fallback" : "rules"
  }

  const answerText = [
    plan.summary,
    plan.scheduleNote ? `Schedule: ${plan.scheduleNote}` : "",
    ...plan.steps.map(
      (s) =>
        `Day ${s.day} — ${s.title} (${s.channel}): ${s.subject ? s.subject + " · " : ""}${s.body}`,
    ),
    plan.nextAction ? `Next: ${plan.nextAction}` : "",
  ]
    .filter(Boolean)
    .join("\n")

  return {
    answer: answerText.slice(0, 2000),
    plan,
    source,
    usage,
    lead: {
      id: lead.id,
      organisation_name: lead.organisation_name,
      contact_name: lead.contact_name,
      stream_name: lead.stream_name,
    },
    sequence: { id: sequence?.id, name: sequence?.name },
  }
}
