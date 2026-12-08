import { corsJson } from "../../_lib/crm-db.js"
import { withOrgAuth } from "../../_lib/crm-request-auth.js"
import { getGoogleInsights } from "../../_lib/crm-channels.js"

export async function onRequest(context) {
  return withOrgAuth(context, async ({ request, env, slug }) => {
    if (request.method !== "GET") return corsJson(405, { ok: false, error: "Use GET" })
    try {
      const data = await getGoogleInsights(env, slug)
      return corsJson(200, { ok: true, ...data })
    } catch (error) {
      console.error("crm google failed", error)
      return corsJson(500, { ok: false, error: error instanceof Error ? error.message : "Google failed" })
    }
  })
}
