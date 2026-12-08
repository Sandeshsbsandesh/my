import { corsJson } from "../../_lib/crm-db.js"
import { withOrgAuth } from "../../_lib/crm-request-auth.js"
import {
  canSendWhatsapp,
  listInbox,
  listWhatsappTemplates,
  queueWhatsappOutbound,
  upsertWhatsappTemplate,
} from "../../_lib/crm-channels.js"

export async function onRequest(context) {
  return withOrgAuth(context, async ({ request, env, slug, url }) => {
    const action = url.searchParams.get("action") || ""
    try {
      if (request.method === "GET") {
        if (action === "inbox") {
          const data = await listInbox(env, slug, url.searchParams.get("limit") || "40")
          return corsJson(200, { ok: true, ...data })
        }
        if (action === "can-send") {
          const leadId = url.searchParams.get("leadId")
          if (!leadId) return corsJson(400, { ok: false, error: "leadId required" })
          const data = await canSendWhatsapp(env, leadId, slug)
          return corsJson(200, { ok: true, ...data })
        }
        const data = await listWhatsappTemplates(env, slug)
        return corsJson(200, { ok: true, ...data })
      }

      if (request.method === "POST") {
        const payload = await request.json().catch(() => ({}))
        if (action === "send") {
          const data = await queueWhatsappOutbound(env, payload, slug)
          return corsJson(200, { ok: true, ...data })
        }
        const template = await upsertWhatsappTemplate(env, payload, slug)
        return corsJson(200, { ok: true, template })
      }

      return corsJson(405, { ok: false, error: "Use GET or POST" })
    } catch (error) {
      console.error("crm whatsapp failed", error)
      return corsJson(400, { ok: false, error: error instanceof Error ? error.message : "WhatsApp failed" })
    }
  })
}
