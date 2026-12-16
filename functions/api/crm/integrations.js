import { corsJson } from "../../_lib/crm-db.js"
import { withOrgAuth } from "../../_lib/crm-request-auth.js"
import {
  connectIntegration,
  disconnectIntegration,
  getIntegrationConnectSchema,
  listAuditLogs,
  listIntegrations,
} from "../../_lib/crm-integrations.js"

export async function onRequest(context) {
  return withOrgAuth(context, async ({ request, env, slug, url }) => {
    try {
      const provider = url.searchParams.get("provider") || ""
      const action = url.searchParams.get("action") || ""

      if (request.method === "GET") {
        if (action === "audit") {
          const data = await listAuditLogs(env, slug, url.searchParams.get("limit") || "50")
          return corsJson(200, { ok: true, ...data })
        }
        if (action === "schema") {
          if (!provider) return corsJson(400, { ok: false, error: "provider is required" })
          const schema = getIntegrationConnectSchema(provider, env)
          if (!schema) return corsJson(404, { ok: false, error: "No connect schema for provider" })
          return corsJson(200, { ok: true, schema })
        }
        const data = await listIntegrations(env, slug)
        return corsJson(200, { ok: true, ...data })
      }

      if (request.method === "POST") {
        if (!provider) return corsJson(400, { ok: false, error: "provider is required" })
        const payload = await request.json().catch(() => ({}))
        if (action === "disconnect") {
          const card = await disconnectIntegration(env, provider, slug)
          return corsJson(200, { ok: true, integration: card })
        }
        const card = await connectIntegration(env, provider, payload, slug)
        return corsJson(200, { ok: true, integration: card })
      }

      return corsJson(405, { ok: false, error: "Use GET or POST" })
    } catch (error) {
      console.error("crm integrations failed", error)
      const message = error instanceof Error ? error.message : "Integrations failed"
      const status = /required|invalid|failed|needs|schema/i.test(message) ? 400 : 500
      return corsJson(status, { ok: false, error: message })
    }
  })
}
