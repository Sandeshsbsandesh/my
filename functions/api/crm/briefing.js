import { corsJson } from "../../_lib/crm-db.js"
import { withOrgAuth } from "../../_lib/crm-request-auth.js"
import { getAgentBriefing } from "../../_lib/crm-agent-briefing.js"

export async function onRequest(context) {
  return withOrgAuth(context, async ({ request, env, slug, access }) => {
    try {
      if (request.method !== "GET") {
        return corsJson(405, { ok: false, error: "Use GET" })
      }
      const data = await getAgentBriefing(env, slug, access.org)
      return corsJson(200, { ok: true, ...data })
    } catch (error) {
      console.error("crm briefing failed", error)
      return corsJson(500, {
        ok: false,
        error: error instanceof Error ? error.message : "Briefing failed",
      })
    }
  })
}
