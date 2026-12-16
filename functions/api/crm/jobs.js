import { corsJson } from "../../_lib/crm-db.js"
import { withOrgAuth } from "../../_lib/crm-request-auth.js"
import { listJobs } from "../../_lib/crm-service.js"

export async function onRequest(context) {
  return withOrgAuth(context, async ({ request, env, slug, url, access }) => {
    if (request.method !== "GET") return corsJson(405, { ok: false, error: "Use GET" })
    try {
      const data = await listJobs(
        env,
        slug,
        url.searchParams.get("status") || "pending",
        url.searchParams.get("limit") || "50",
        access.org,
      )
      return corsJson(200, { ok: true, ...data })
    } catch (error) {
      console.error("crm jobs failed", error)
      return corsJson(500, { ok: false, error: error instanceof Error ? error.message : "Jobs failed" })
    }
  })
}
