import { corsJson } from "../../_lib/crm-db.js"
import { withOrgAuth } from "../../_lib/crm-request-auth.js"
import { createLead, listLeads } from "../../_lib/crm-service.js"

export async function onRequest(context) {
  return withOrgAuth(context, async ({ request, env, slug, url }) => {
    try {
      if (request.method === "GET") {
        const data = await listLeads(env, slug, url.searchParams.get("limit") || "50")
        return corsJson(200, { ok: true, ...data })
      }
      if (request.method === "POST") {
        const payload = await request.json().catch(() => ({}))
        const data = await createLead(env, payload, slug)
        return corsJson(201, { ok: true, ...data })
      }
      return corsJson(405, { ok: false, error: "Use GET or POST" })
    } catch (error) {
      console.error("crm leads failed", error)
      return corsJson(500, { ok: false, error: error instanceof Error ? error.message : "Leads failed" })
    }
  })
}
