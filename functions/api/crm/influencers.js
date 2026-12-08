import { corsJson } from "../../_lib/crm-db.js"
import { withOrgAuth } from "../../_lib/crm-request-auth.js"
import {
  createCollaboration,
  createInfluencer,
  getInfluencerHubOverview,
  listCollaborations,
  listInfluencers,
  updateCollaboration,
  updateInfluencer,
} from "../../_lib/crm-influencers.js"

function statusOf(error) {
  return error?.status && Number.isFinite(error.status) ? error.status : 500
}

export async function onRequest(context) {
  return withOrgAuth(context, async ({ request, env, slug, url }) => {
    try {
      const action = url.searchParams.get("action") || "list"
      const id = url.searchParams.get("id") || ""

      if (request.method === "GET" && action === "overview") {
        const data = await getInfluencerHubOverview(env, slug)
        return corsJson(200, { ok: true, ...data })
      }

      if (request.method === "GET" && action === "collaborations") {
        const data = await listCollaborations(env, slug, {
          status: url.searchParams.get("status") || "",
          influencerId: url.searchParams.get("influencerId") || "",
        })
        return corsJson(200, { ok: true, ...data })
      }

      if (request.method === "GET") {
        const data = await listInfluencers(env, slug, {
          q: url.searchParams.get("q") || "",
          niche: url.searchParams.get("niche") || "",
          city: url.searchParams.get("city") || "",
          platform: url.searchParams.get("platform") || "",
          limit: url.searchParams.get("limit") || "100",
        })
        return corsJson(200, { ok: true, ...data })
      }

      if (request.method === "POST") {
        const payload = await request.json().catch(() => ({}))
        if (action === "collaboration") {
          const data = await createCollaboration(env, payload, slug)
          return corsJson(201, { ok: true, ...data })
        }
        const data = await createInfluencer(env, payload, slug)
        return corsJson(201, { ok: true, ...data })
      }

      if (request.method === "PATCH") {
        const payload = await request.json().catch(() => ({}))
        if (!id) return corsJson(400, { ok: false, error: "id required" })
        if (action === "collaboration") {
          const data = await updateCollaboration(env, id, payload, slug)
          return corsJson(200, { ok: true, ...data })
        }
        const data = await updateInfluencer(env, id, payload, slug)
        return corsJson(200, { ok: true, ...data })
      }

      return corsJson(405, { ok: false, error: "Use GET, POST or PATCH" })
    } catch (error) {
      console.error("crm influencers failed", error)
      return corsJson(statusOf(error), {
        ok: false,
        error: error instanceof Error ? error.message : "Influencers failed",
      })
    }
  })
}
