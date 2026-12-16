import { sqlClient } from "./crm-db.js"
import { openaiChat } from "./crm-openai.js"
import { resolveOrg } from "./crm-service.js"

/** In-memory cache — avoid repeat OpenAI calls on every Today refresh. */
const cache = new Map()
const CACHE_TTL_MS = 3 * 60 * 1000

function cacheKey(orgId) {
  return `briefing:${orgId}`
}

/** Compact desk snapshot — intentionally tiny for cheap tokens. */
async function buildSnapshot(sql, orgId) {
  const [metrics, due, recent] = await Promise.all([
    sql`
      select
        (select count(*)::int from leads where organization_id = ${orgId}) as leads,
        (select count(*)::int from scheduled_jobs where organization_id = ${orgId} and status = 'pending') as followups,
        (select count(*)::int from scheduled_jobs where organization_id = ${orgId} and status = 'pending' and scheduled_at <= now()) as due,
        (select count(*)::int from leads where organization_id = ${orgId} and stage = 'demo_scheduled') as meetings,
        (select count(*)::int from email_logs where organization_id = ${orgId} and created_at::date = (now() at time zone 'Asia/Kolkata')::date) as sent_today
    `,
    sql`
      select
        coalesce(nullif(c.full_name, ''), nullif(l.organisation_name, ''), 'lead') as who,
        coalesce(s.prompt_key, j.status, 'followup') as step
      from scheduled_jobs j
      join leads l on l.id = j.lead_id
      left join sequence_steps s on s.id = j.step_id
      left join lateral (
        select full_name from lead_contacts
        where lead_id = l.id
        order by is_primary desc, created_at asc
        limit 1
      ) c on true
      where j.organization_id = ${orgId} and j.status = 'pending' and j.scheduled_at <= now()
      order by j.scheduled_at asc
      limit 3
    `,
    sql`
      select left(coalesce(summary, activity_type, ''), 60) as line
      from lead_activities
      where organization_id = ${orgId}
      order by created_at desc
      limit 3
    `,
  ])

  const m = metrics[0] || {}
  return {
    leads: Number(m.leads || 0),
    followups: Number(m.followups || 0),
    due: Number(m.due || 0),
    meetings: Number(m.meetings || 0),
    sent_today: Number(m.sent_today || 0),
    next: due.map((row) => ({ who: row.who, step: row.step })),
    recent: recent.map((row) => row.line).filter(Boolean),
  }
}

function fallbackBriefing(snapshot) {
  if (snapshot.due > 0) {
    const first = snapshot.next[0]
    return first
      ? `${snapshot.due} draft${snapshot.due === 1 ? "" : "s"} due — start with ${first.who} (${first.step}).`
      : `${snapshot.due} follow-up${snapshot.due === 1 ? "" : "s"} due now. Open Approvals.`
  }
  if (snapshot.leads === 0) {
    return "No urgent work yet. Add a lead, then approve a draft."
  }
  if (snapshot.followups > 0) {
    return `${snapshot.leads} leads · ${snapshot.followups} follow-ups queued. Nothing due right now.`
  }
  return `${snapshot.leads} leads in the desk. Schedule a sequence or import more.`
}

export async function getAgentBriefing(env = {}, slug, orgHint = null) {
  const sql = sqlClient(env)
  const org = orgHint?.id ? orgHint : await resolveOrg(sql, slug)
  const key = cacheKey(org.id)
  const hit = cache.get(key)
  if (hit && hit.expiresAt > Date.now()) {
    return { ...hit.payload, cached: true }
  }

  const snapshot = await buildSnapshot(sql, org.id)
  let briefing = fallbackBriefing(snapshot)
  let usage = { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 }
  let source = "rules"

  try {
    const result = await openaiChat(env, {
      system:
        "You are an Indian sales desk expert. Brief the teammate in one short sentence (max 28 words). Action-first. Simple English. No markdown, no greeting.",
      user: JSON.stringify(snapshot),
      maxTokens: 256,
    })
    if (result.text) {
      briefing = result.text.slice(0, 220)
      usage = result.usage
      source = "openai"
    }
  } catch (error) {
    // Keep rules fallback — still useful if key/model fails.
    console.warn("agent briefing openai failed", error instanceof Error ? error.message : error)
  }

  const payload = {
    briefing,
    snapshot,
    usage,
    source,
    cached: false,
  }
  cache.set(key, { expiresAt: Date.now() + CACHE_TTL_MS, payload })
  return payload
}
