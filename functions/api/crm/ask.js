import { corsJson } from "../../_lib/crm-db.js"
import { withOrgAuth } from "../../_lib/crm-request-auth.js"
import { askAgent, askLeadPlan } from "../../_lib/crm-agent-ask.js"

export async function onRequest(context) {
  return withOrgAuth(context, async ({ request, env, slug, access, url }) => {
    try {
      if (request.method !== "POST") {
        return corsJson(405, { ok: false, error: "Use POST" })
      }
      const body = await request.json().catch(() => ({}))
      const action = String(url.searchParams.get("action") || body.action || "").trim()
      const leadId = body.leadId || body.lead_id || url.searchParams.get("leadId") || ""

      if (action === "lead-plan" || leadId) {
        const data = await askLeadPlan(env, leadId, slug, access.org)
        return corsJson(200, { ok: true, ...data })
      }

      const question = body.question || body.ask || body.q || ""
      const data = await askAgent(env, question, slug, access.org)
      return corsJson(200, { ok: true, ...data })
    } catch (error) {
      console.error("crm ask failed", error)
      const message = error instanceof Error ? error.message : "Ask failed"
      const status = error?.status || (/question|required|lead id|OPENAI|not found/i.test(message) ? 400 : 500)
      return corsJson(status, { ok: false, error: message })
    }
  })
}
