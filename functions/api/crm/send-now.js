import { corsJson, sqlClient } from "../../_lib/crm-db.js"
import { ensureTenant, runCron } from "../../_lib/crm-service.js"

/**
 * Make the next pending job for a lead due immediately, then process cron.
 * POST /api/crm/send-now
 * Body: { "leadId": "..." }  OR omit to process all due jobs
 */
export async function onRequest(context) {
  if (context.request.method === "OPTIONS") return corsJson(204, {})
  if (context.request.method !== "POST") {
    return corsJson(405, { ok: false, error: "Use POST", usage: { path: "/api/crm/send-now", body: { leadId: "optional" } } })
  }

  try {
    const payload = await context.request.json().catch(() => ({}))
    const leadId = payload.leadId || payload.lead_id || null
    const slug = payload.org || "goodkarma"
    const sql = sqlClient(context.env)
    await ensureTenant(sql, slug)

    if (leadId) {
      await sql`
        update scheduled_jobs
        set scheduled_at = now(),
            status = 'pending',
            last_error = null,
            updated_at = now()
        where lead_id = ${leadId}
          and status = 'pending'
          and id = (
            select id from scheduled_jobs
            where lead_id = ${leadId} and status = 'pending'
            order by scheduled_at asc
            limit 1
          )
      `
    }

    const result = await runCron(context.env, { limit: payload.limit || 25 })
    return corsJson(200, { ok: true, ...result })
  } catch (error) {
    console.error("crm send-now failed", error)
    return corsJson(500, { ok: false, error: error instanceof Error ? error.message : "Send now failed" })
  }
}
