import { corsJson } from "../../_lib/crm-db.js"
import { withOrgAuth } from "../../_lib/crm-request-auth.js"
import {
  createBoostCampaign,
  createPrContact,
  createPrCoverage,
  createPrRelease,
  distributePrRelease,
  getBoostPrOverview,
  launchBoostCampaign,
  listBoostCampaigns,
  listPrContacts,
  listPrCoverage,
  listPrOutreach,
  listPrReleases,
  refreshBoostMetrics,
  setBoostStatus,
  updatePrOutreach,
  updatePrRelease,
} from "../../_lib/crm-boost-pr.js"

function statusOf(error) {
  return error?.status && Number.isFinite(error.status) ? error.status : 500
}

export async function onRequest(context) {
  return withOrgAuth(context, async ({ request, env, slug, url }) => {
    try {
      const action = url.searchParams.get("action") || "overview"
      const id = url.searchParams.get("id") || ""
      const section = url.searchParams.get("section") || ""

      if (request.method === "GET") {
        if (action === "overview") {
          const data = await getBoostPrOverview(env, slug)
          return corsJson(200, { ok: true, ...data })
        }
        if (action === "boosts" || section === "boost") {
          const data = await listBoostCampaigns(env, slug, {
            platform: url.searchParams.get("platform") || "",
            status: url.searchParams.get("status") || "",
          })
          return corsJson(200, { ok: true, ...data })
        }
        if (action === "contacts") {
          const data = await listPrContacts(env, slug, { q: url.searchParams.get("q") || "" })
          return corsJson(200, { ok: true, ...data })
        }
        if (action === "releases") {
          const data = await listPrReleases(env, slug)
          return corsJson(200, { ok: true, ...data })
        }
        if (action === "outreach") {
          const data = await listPrOutreach(env, slug)
          return corsJson(200, { ok: true, ...data })
        }
        if (action === "coverage") {
          const data = await listPrCoverage(env, slug)
          return corsJson(200, { ok: true, ...data })
        }
        const data = await getBoostPrOverview(env, slug)
        return corsJson(200, { ok: true, ...data })
      }

      if (request.method === "POST") {
        const payload = await request.json().catch(() => ({}))

        if (action === "boost-create") {
          const data = await createBoostCampaign(env, payload, slug)
          return corsJson(201, { ok: true, ...data })
        }
        if (action === "boost-launch" && id) {
          const data = await launchBoostCampaign(env, id, slug)
          return corsJson(200, { ok: true, ...data })
        }
        if (action === "boost-refresh" && id) {
          const data = await refreshBoostMetrics(env, id, slug)
          return corsJson(200, { ok: true, ...data })
        }
        if (action === "boost-status" && id) {
          const data = await setBoostStatus(env, id, payload.status, payload, slug)
          return corsJson(200, { ok: true, ...data })
        }
        if (action === "contact-create") {
          const data = await createPrContact(env, payload, slug)
          return corsJson(201, { ok: true, ...data })
        }
        if (action === "release-create") {
          const data = await createPrRelease(env, payload, slug)
          return corsJson(201, { ok: true, ...data })
        }
        if (action === "release-update" && id) {
          const data = await updatePrRelease(env, id, payload, slug)
          return corsJson(200, { ok: true, ...data })
        }
        if (action === "release-distribute" && id) {
          const data = await distributePrRelease(env, id, payload, slug)
          return corsJson(200, { ok: true, ...data })
        }
        if (action === "outreach-update" && id) {
          const data = await updatePrOutreach(env, id, payload, slug)
          return corsJson(200, { ok: true, ...data })
        }
        if (action === "coverage-create") {
          const data = await createPrCoverage(env, payload, slug)
          return corsJson(201, { ok: true, ...data })
        }

        return corsJson(400, { ok: false, error: "Unknown action" })
      }

      return corsJson(405, { ok: false, error: "Use GET or POST" })
    } catch (error) {
      console.error("crm boost-pr failed", error)
      return corsJson(statusOf(error), {
        ok: false,
        error: error instanceof Error ? error.message : "Boost & PR failed",
      })
    }
  })
}
