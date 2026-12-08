import { corsJson } from "../../_lib/crm-db.js"
import { withOrgAuth } from "../../_lib/crm-request-auth.js"
import {
  decideCreatorsApproval,
  getBrandKit,
  getCreatorsWorkspaceOverview,
  listCreatorsApprovals,
  saveBrandKit,
} from "../../_lib/crm-creators.js"

function statusOf(error) {
  return error?.status && Number.isFinite(error.status) ? error.status : 500
}

export async function onRequest(context) {
  return withOrgAuth(context, async ({ request, env, slug, url }) => {
    try {
      const action = url.searchParams.get("action") || "overview"

      if (request.method === "GET") {
        if (action === "brand") {
          const data = await getBrandKit(env, slug)
          return corsJson(200, { ok: true, ...data })
        }
        if (action === "approvals") {
          const data = await listCreatorsApprovals(env, slug)
          return corsJson(200, { ok: true, ...data })
        }
        const data = await getCreatorsWorkspaceOverview(env, slug)
        return corsJson(200, { ok: true, ...data })
      }

      if (request.method === "POST") {
        const payload = await request.json().catch(() => ({}))
        if (action === "brand-save") {
          const data = await saveBrandKit(env, payload, slug)
          return corsJson(200, { ok: true, ...data })
        }
        if (action === "approval-decide") {
          const data = await decideCreatorsApproval(env, payload, slug)
          return corsJson(200, { ok: true, ...data })
        }
        return corsJson(400, { ok: false, error: "Unknown action" })
      }

      return corsJson(405, { ok: false, error: "Use GET or POST" })
    } catch (error) {
      console.error("crm creators failed", error)
      return corsJson(statusOf(error), {
        ok: false,
        error: error instanceof Error ? error.message : "Creators workspace failed",
      })
    }
  })
}
