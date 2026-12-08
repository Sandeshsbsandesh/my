import { corsJson } from "../../_lib/crm-db.js"
import { withOrgAuth } from "../../_lib/crm-request-auth.js"
import { listFormEndpoints, submitPublicForm } from "../../_lib/crm-channels.js"

export async function onRequest(context) {
  if (context.request.method === "OPTIONS") return corsJson(204, {})
  const url = new URL(context.request.url)
  const action = url.searchParams.get("action") || ""
  const publicKey = url.searchParams.get("key") || ""

  // Public form capture — no login
  if (context.request.method === "POST" && (action === "submit" || publicKey)) {
    try {
      const payload = await context.request.json().catch(() => ({}))
      const key = publicKey || payload.publicKey || payload.public_key
      if (!key) return corsJson(400, { ok: false, error: "public key required" })
      const data = await submitPublicForm(context.env, key, payload)
      return corsJson(201, data)
    } catch (error) {
      console.error("crm forms failed", error)
      return corsJson(400, { ok: false, error: error instanceof Error ? error.message : "Form failed" })
    }
  }

  return withOrgAuth(context, async ({ request, env, slug }) => {
    try {
      if (request.method === "GET") {
        const data = await listFormEndpoints(env, slug)
        return corsJson(200, { ok: true, ...data })
      }
      return corsJson(405, { ok: false, error: "Use GET or POST ?action=submit" })
    } catch (error) {
      console.error("crm forms failed", error)
      return corsJson(400, { ok: false, error: error instanceof Error ? error.message : "Form failed" })
    }
  })
}
