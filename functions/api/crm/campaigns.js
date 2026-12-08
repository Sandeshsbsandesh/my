import { corsJson } from "../../_lib/crm-db.js"
import { withOrgAuth } from "../../_lib/crm-request-auth.js"
import {
  createCampaign,
  getCampaign,
  getCampaignPlannerOverview,
  listCampaigns,
  refreshCampaignPerformance,
  updateCampaign,
  updateCampaignActivity,
} from "../../_lib/crm-campaigns.js"

function statusOf(error) {
  return error?.status && Number.isFinite(error.status) ? error.status : 500
}

export async function onRequest(context) {
  return withOrgAuth(context, async ({ request, env, slug, url }) => {
    try {
      const action = url.searchParams.get("action") || "list"
      const id = url.searchParams.get("id") || ""

      if (request.method === "GET") {
        if (action === "overview") {
          const data = await getCampaignPlannerOverview(env, slug)
          return corsJson(200, { ok: true, ...data })
        }
        if (action === "detail" && id) {
          const data = await getCampaign(env, id, slug)
          return corsJson(200, { ok: true, ...data })
        }
        const data = await listCampaigns(env, slug, {
          status: url.searchParams.get("status") || "",
          q: url.searchParams.get("q") || "",
        })
        return corsJson(200, { ok: true, ...data })
      }

      if (request.method === "POST") {
        const payload = await request.json().catch(() => ({}))
        if (action === "update" && id) {
          const data = await updateCampaign(env, id, payload, slug)
          return corsJson(200, { ok: true, ...data })
        }
        if (action === "activity" && id) {
          const data = await updateCampaignActivity(env, id, payload, slug)
          return corsJson(200, { ok: true, ...data })
        }
        if (action === "refresh" && id) {
          const data = await refreshCampaignPerformance(env, id, slug)
          return corsJson(200, { ok: true, ...data })
        }
        const data = await createCampaign(env, payload, slug)
        return corsJson(201, { ok: true, ...data })
      }

      return corsJson(405, { ok: false, error: "Use GET or POST" })
    } catch (error) {
      console.error("crm campaigns failed", error)
      return corsJson(statusOf(error), {
        ok: false,
        error: error instanceof Error ? error.message : "Campaign planner failed",
      })
    }
  })
}
