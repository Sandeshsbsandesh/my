import { corsJson } from "../../_lib/crm-db.js"
import {
  canSendWhatsapp,
  listInbox,
  listWhatsappTemplates,
  queueWhatsappOutbound,
  upsertWhatsappTemplate,
} from "../../_lib/crm-channels.js"

export async function onRequest(context) {
  if (context.request.method === "OPTIONS") return corsJson(204, {})
  const url = new URL(context.request.url)
  const slug = url.searchParams.get("org") || "goodkarma"
  const action = url.searchParams.get("action") || ""

  try {
    if (context.request.method === "GET") {
      if (action === "inbox") {
        const data = await listInbox(context.env, slug, url.searchParams.get("limit") || "40")
        return corsJson(200, { ok: true, ...data })
      }
      if (action === "can-send") {
        const leadId = url.searchParams.get("leadId")
        if (!leadId) return corsJson(400, { ok: false, error: "leadId required" })
        const data = await canSendWhatsapp(context.env, leadId, slug)
        return corsJson(200, { ok: true, ...data })
      }
      const data = await listWhatsappTemplates(context.env, slug)
      return corsJson(200, { ok: true, ...data })
    }

    if (context.request.method === "POST") {
      const payload = await context.request.json().catch(() => ({}))
      if (action === "send") {
        const data = await queueWhatsappOutbound(context.env, payload, slug)
        return corsJson(200, { ok: true, ...data })
      }
      const template = await upsertWhatsappTemplate(context.env, payload, slug)
      return corsJson(200, { ok: true, template })
    }

    return corsJson(405, { ok: false, error: "Use GET or POST" })
  } catch (error) {
    console.error("crm whatsapp failed", error)
    return corsJson(400, { ok: false, error: error instanceof Error ? error.message : "WhatsApp failed" })
  }
}
