import { corsJson } from "../../_lib/crm-db.js"
import { runCron } from "../../_lib/crm-service.js"

/**
 * Combined Cron API — open for external timers (Azure / Logic Apps).
 * POST /api/crm/cron
 * Body (optional): { "limit": 25 }
 */
export async function onRequest(context) {
  if (context.request.method === "OPTIONS") return corsJson(204, {})
  if (context.request.method !== "POST") {
    return corsJson(405, {
      ok: false,
      error: "Use POST",
      usage: { method: "POST", path: "/api/crm/cron", body: { limit: 25 } },
    })
  }

  try {
    let payload = {}
    try {
      payload = await context.request.json()
    } catch {
      payload = {}
    }
    const result = await runCron(context.env, payload)
    return corsJson(200, result)
  } catch (error) {
    console.error("crm cron failed", error)
    return corsJson(500, { ok: false, error: error instanceof Error ? error.message : "Cron failed" })
  }
}
