import { corsJson } from "../../_lib/crm-db.js"
import { withOrgAuth } from "../../_lib/crm-request-auth.js"
import {
  deleteLeadPlan,
  getLeadPlan,
  listLeadPlans,
  saveLeadPlan,
  setLeadPreferredSequence,
  updateLeadPlan,
} from "../../_lib/crm-lead-plans.js"

export async function onRequest(context) {
  return withOrgAuth(context, async ({ request, env, slug, access, url }) => {
    try {
      const id = url.searchParams.get("id") || ""
      const leadId = url.searchParams.get("leadId") || ""
      const action = url.searchParams.get("action") || ""

      if (request.method === "GET") {
        if (id) {
          const data = await getLeadPlan(env, id, slug, access.org)
          return corsJson(200, { ok: true, ...data })
        }
        const data = await listLeadPlans(env, slug, access.org, { leadId })
        return corsJson(200, { ok: true, ...data })
      }

      if (request.method === "POST") {
        const payload = await request.json().catch(() => ({}))
        if (action === "prefer-sequence") {
          const data = await setLeadPreferredSequence(
            env,
            payload.leadId || leadId,
            payload.sequenceId,
            slug,
            access.org,
          )
          return corsJson(200, { ok: true, ...data })
        }
        if (id || action === "update") {
          const data = await updateLeadPlan(env, id || payload.id, payload, slug, access.org)
          return corsJson(200, { ok: true, ...data })
        }
        const data = await saveLeadPlan(env, payload, slug, access.org)
        return corsJson(201, { ok: true, ...data })
      }

      if (request.method === "PATCH" || request.method === "PUT") {
        const payload = await request.json().catch(() => ({}))
        const data = await updateLeadPlan(env, id || payload.id, payload, slug, access.org)
        return corsJson(200, { ok: true, ...data })
      }

      if (request.method === "DELETE") {
        const data = await deleteLeadPlan(env, id, slug, access.org)
        return corsJson(200, { ok: true, ...data })
      }

      return corsJson(405, { ok: false, error: "Use GET, POST, PATCH, or DELETE" })
    } catch (error) {
      console.error("crm plans failed", error)
      const message = error instanceof Error ? error.message : "Plans failed"
      const status = error?.status || (/required|not found/i.test(message) ? 400 : 500)
      return corsJson(status, { ok: false, error: message })
    }
  })
}
