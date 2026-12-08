import { corsJson } from "../../_lib/crm-db.js"
import { withOrgAuth } from "../../_lib/crm-request-auth.js"
import {
  CONTENT_TEMPLATES,
  createContentItem,
  getContentItem,
  getContentStudioOverview,
  listContentItems,
  reviseContentItem,
  setContentApproval,
} from "../../_lib/crm-content.js"

function statusOf(error) {
  return error?.status && Number.isFinite(error.status) ? error.status : 500
}

export async function onRequest(context) {
  return withOrgAuth(context, async ({ request, env, slug, url }) => {
    try {
      const action = url.searchParams.get("action") || "list"
      const id = url.searchParams.get("id") || ""

      if (request.method === "GET" && action === "overview") {
        const data = await getContentStudioOverview(env, slug)
        return corsJson(200, { ok: true, ...data })
      }

      if (request.method === "GET" && action === "templates") {
        return corsJson(200, { ok: true, templates: CONTENT_TEMPLATES })
      }

      if (request.method === "GET" && action === "detail" && id) {
        const data = await getContentItem(env, id, slug)
        return corsJson(200, { ok: true, ...data })
      }

      if (request.method === "GET") {
        const data = await listContentItems(env, slug, {
          status: url.searchParams.get("status") || "",
          type: url.searchParams.get("type") || "",
          q: url.searchParams.get("q") || "",
        })
        return corsJson(200, { ok: true, ...data })
      }

      if (request.method === "POST") {
        const payload = await request.json().catch(() => ({}))
        if (action === "revise" && id) {
          const data = await reviseContentItem(env, id, payload, slug)
          return corsJson(200, { ok: true, ...data })
        }
        if (action === "approve" && id) {
          const data = await setContentApproval(env, id, payload.approvalStatus || payload.status, slug)
          return corsJson(200, { ok: true, ...data })
        }
        const data = await createContentItem(env, payload, slug)
        return corsJson(201, { ok: true, ...data })
      }

      return corsJson(405, { ok: false, error: "Use GET or POST" })
    } catch (error) {
      console.error("crm content failed", error)
      return corsJson(statusOf(error), {
        ok: false,
        error: error instanceof Error ? error.message : "Content studio failed",
      })
    }
  })
}
