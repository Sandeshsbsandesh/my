import { corsJson } from "../../_lib/crm-db.js"
import { withOrgAuth } from "../../_lib/crm-request-auth.js"
import { bulkCreateLeads, createLead, deleteLead, getLead, listLeads, updateLead } from "../../_lib/crm-service.js"

export async function onRequest(context) {
  return withOrgAuth(context, async ({ request, env, slug, url, access }) => {
    try {
      const leadId = url.searchParams.get("id")
      const action = url.searchParams.get("action") || ""

      if (request.method === "GET") {
        if (leadId) {
          const data = await getLead(env, leadId, slug, access.org)
          return corsJson(200, { ok: true, ...data })
        }
        const data = await listLeads(
          env,
          slug,
          url.searchParams.get("limit") || "200",
          access.org,
        )
        return corsJson(200, {
          ok: true,
          leads: data.leads,
          total: data.total,
          limit: data.limit,
          truncated: data.truncated,
        })
      }

      if (request.method === "POST") {
        const payload = await request.json().catch(() => ({}))
        if (action === "bulk" || Array.isArray(payload.leads)) {
          const data = await bulkCreateLeads(env, payload, slug)
          return corsJson(201, { ok: true, ...data })
        }
        const data = await createLead(env, payload, slug)
        return corsJson(201, { ok: true, ...data })
      }

      if (request.method === "PATCH" || request.method === "PUT") {
        const payload = await request.json().catch(() => ({}))
        const id = leadId || payload.id
        const data = await updateLead(env, id, payload, slug, access.org)
        return corsJson(200, { ok: true, ...data })
      }

      if (request.method === "DELETE") {
        const data = await deleteLead(env, leadId, slug, access.org)
        return corsJson(200, { ok: true, ...data })
      }

      return corsJson(405, { ok: false, error: "Use GET, POST, PATCH, or DELETE" })
    } catch (error) {
      console.error("crm leads failed", error)
      const message = error instanceof Error ? error.message : "Leads failed"
      const status = error?.status || (/required|valid|not found|already/i.test(message) ? 400 : 500)
      return corsJson(status, { ok: false, error: message })
    }
  })
}
