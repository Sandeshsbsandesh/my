import { corsJson, sqlClient } from "../../_lib/crm-db.js"
import { withOrgAuth } from "../../_lib/crm-request-auth.js"
import { runCron } from "../../_lib/crm-service.js"

/**
 * Make the next pending job for a lead due immediately, then process cron.
 * POST /api/crm/send-now
 */
export async function onRequest(context) {
  return withOrgAuth(context, async ({ request, env, slug }) => {
    if (request.method !== "POST") {
      return corsJson(405, {
        ok: false,
        error: "Use POST",
        usage: { path: "/api/crm/send-now", body: { leadId: "optional" } },
      })
    }

    try {
      const payload = await request.json().catch(() => ({}))
      const leadId = payload.leadId || payload.lead_id || null
      const sql = sqlClient(env)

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

      const result = await runCron(env, { limit: payload.limit || 25, org: slug })
      return corsJson(200, { ok: true, ...result })
    } catch (error) {
      console.error("crm send-now failed", error)
      return corsJson(500, { ok: false, error: error instanceof Error ? error.message : "Send now failed" })
    }
  })
}
