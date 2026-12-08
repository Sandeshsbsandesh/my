import { corsJson } from "../../_lib/crm-db.js"
import { withOrgAuth } from "../../_lib/crm-request-auth.js"
import {
  createPublishItem,
  enqueueFromContent,
  getPublisherOverview,
  listPublishCalendar,
  listPublishQueue,
  publishNow,
  setPublishStatus,
  updatePublishItem,
} from "../../_lib/crm-publisher.js"

function statusOf(error) {
  return error?.status && Number.isFinite(error.status) ? error.status : 500
}

export async function onRequest(context) {
  return withOrgAuth(context, async ({ request, env, slug, url }) => {
    try {
      const action = url.searchParams.get("action") || "list"
      const id = url.searchParams.get("id") || ""

      if (request.method === "GET" && action === "overview") {
        const data = await getPublisherOverview(env, slug)
        return corsJson(200, { ok: true, ...data })
      }

      if (request.method === "GET" && action === "calendar") {
        const data = await listPublishCalendar(env, slug, {
          from: url.searchParams.get("from") || "",
          to: url.searchParams.get("to") || "",
        })
        return corsJson(200, { ok: true, ...data })
      }

      if (request.method === "GET") {
        const data = await listPublishQueue(env, slug, {
          status: url.searchParams.get("status") || "",
          platform: url.searchParams.get("platform") || "",
          q: url.searchParams.get("q") || "",
        })
        return corsJson(200, { ok: true, ...data })
      }

      if (request.method === "POST") {
        const payload = await request.json().catch(() => ({}))

        if (action === "enqueue" && (payload.contentId || payload.content_id)) {
          const data = await enqueueFromContent(env, payload.contentId || payload.content_id, payload, slug)
          return corsJson(201, { ok: true, ...data })
        }
        if (action === "update" && id) {
          const data = await updatePublishItem(env, id, payload, slug)
          return corsJson(200, { ok: true, ...data })
        }
        if (action === "status" && id) {
          const data = await setPublishStatus(env, id, payload.status, payload, slug)
          return corsJson(200, { ok: true, ...data })
        }
        if (action === "publish" && id) {
          const data = await publishNow(env, id, slug)
          return corsJson(200, { ok: true, ...data })
        }

        const data = await createPublishItem(env, payload, slug)
        return corsJson(201, { ok: true, ...data })
      }

      return corsJson(405, { ok: false, error: "Use GET or POST" })
    } catch (error) {
      console.error("crm publisher failed", error)
      return corsJson(statusOf(error), {
        ok: false,
        error: error instanceof Error ? error.message : "Publisher failed",
      })
    }
  })
}
