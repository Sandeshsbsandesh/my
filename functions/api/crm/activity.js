import { corsJson } from "../../_lib/crm-db.js"
import { withOrgAuth } from "../../_lib/crm-request-auth.js"
import { listActivities } from "../../_lib/crm-service.js"

export async function onRequest(context) {
  return withOrgAuth(context, async ({ request, env, slug, url, access }) => {
    if (request.method !== "GET") return corsJson(405, { ok: false, error: "Use GET" })
    try {
      const data = await listActivities(env, slug, url.searchParams.get("limit") || "30", access.org)
      return corsJson(200, { ok: true, ...data })
    } catch (error) {
      console.error("crm activity failed", error)
      return corsJson(500, { ok: false, error: error instanceof Error ? error.message : "Activity failed" })
    }
  })
}
