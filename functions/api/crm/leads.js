import { corsJson } from "../../_lib/crm-db.js"
import { createLead, listLeads } from "../../_lib/crm-service.js"

export async function onRequest(context) {
  if (context.request.method === "OPTIONS") return corsJson(204, {})

  const url = new URL(context.request.url)
  const slug = url.searchParams.get("org") || "goodkarma"

  try {
    if (context.request.method === "GET") {
      const limit = url.searchParams.get("limit") || "50"
      const data = await listLeads(context.env, slug, limit)
      return corsJson(200, { ok: true, ...data })
    }

    if (context.request.method === "POST") {
      const payload = await context.request.json()
      const data = await createLead(context.env, payload, slug)
      return corsJson(201, { ok: true, ...data })
    }

    return corsJson(405, { ok: false, error: "Use GET or POST" })
  } catch (error) {
    console.error("crm leads failed", error)
    const message = error instanceof Error ? error.message : "Leads request failed"
    const status = /required|valid email|already exists|unsubscribe/i.test(message) ? 400 : 500
    return corsJson(status, { ok: false, error: message })
  }
}
