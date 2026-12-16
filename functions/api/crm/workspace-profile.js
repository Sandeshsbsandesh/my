import { corsJson } from "../../_lib/crm-db.js"
import { withOrgAuth } from "../../_lib/crm-request-auth.js"
import { getWorkspaceProfile, updateWorkspaceProfile } from "../../_lib/crm-workspace-profile.js"

export async function onRequest(context) {
  return withOrgAuth(context, async ({ request, env, slug, access }) => {
    try {
      if (request.method === "GET") {
        const data = await getWorkspaceProfile(env, slug, access.org)
        return corsJson(200, { ok: true, ...data })
      }

      if (request.method === "PUT" || request.method === "PATCH") {
        const payload = await request.json().catch(() => ({}))
        const data = await updateWorkspaceProfile(env, payload, slug, access.org)
        return corsJson(200, { ok: true, ...data })
      }

      return corsJson(405, { ok: false, error: "Use GET or PUT" })
    } catch (error) {
      console.error("crm workspace-profile failed", error)
      const message = error instanceof Error ? error.message : "Workspace profile failed"
      const status = /required|too large|must be|not found/i.test(message) ? 400 : 500
      return corsJson(status, { ok: false, error: message })
    }
  })
}
