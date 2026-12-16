import { corsJson } from "../../_lib/crm-db.js"
import { withOrgAuth } from "../../_lib/crm-request-auth.js"
import { createStream, deleteStream, listStreams, updateStream } from "../../_lib/crm-streams.js"

export async function onRequest(context) {
  return withOrgAuth(context, async ({ request, env, slug, url, access }) => {
    try {
      if (request.method === "GET") {
        const data = await listStreams(env, slug, access.org)
        return corsJson(200, { ok: true, ...data })
      }

      if (request.method === "POST") {
        const payload = await request.json().catch(() => ({}))
        const data = await createStream(env, payload, slug, access.org)
        return corsJson(201, { ok: true, ...data })
      }

      if (request.method === "PATCH" || request.method === "PUT") {
        const payload = await request.json().catch(() => ({}))
        const id = url.searchParams.get("id") || payload.id
        const data = await updateStream(env, id, payload, slug, access.org)
        return corsJson(200, { ok: true, ...data })
      }

      if (request.method === "DELETE") {
        const id = url.searchParams.get("id")
        const data = await deleteStream(env, id, slug, access.org)
        return corsJson(200, { ok: true, ...data })
      }

      return corsJson(405, { ok: false, error: "Use GET, POST, PATCH, or DELETE" })
    } catch (error) {
      console.error("crm streams failed", error)
      const message = error instanceof Error ? error.message : "Streams failed"
      const status = /required|empty|not found/i.test(message) ? 400 : 500
      return corsJson(status, { ok: false, error: message })
    }
  })
}
