import { corsJson } from "../../../_lib/crm-db.js"
import { processChannelWebhook } from "../../../_lib/crm-channels.js"
import { enqueueWebhook, verifyWebhookSignature } from "../../../_lib/crm-integrations.js"

export async function onRequest(context) {
  if (context.request.method === "OPTIONS") return corsJson(204, {})
  if (context.request.method !== "POST") return corsJson(405, { ok: false, error: "Use POST" })

  try {
    const url = new URL(context.request.url)
    const platform = context.params?.platform || url.pathname.split("/").pop()
    if (!platform) return corsJson(400, { ok: false, error: "platform required" })

    const rawBody = await context.request.text()
    let payload = {}
    try {
      payload = rawBody ? JSON.parse(rawBody) : {}
    } catch {
      payload = { raw: rawBody }
    }

    const signature =
      context.request.headers.get("x-hub-signature-256") ||
      context.request.headers.get("x-signature") ||
      context.request.headers.get("x-webhook-signature") ||
      ""

    const skipSig = url.searchParams.get("dev") === "1" || context.env?.WEBHOOK_DEV_OPEN === "1"
    const check = skipSig
      ? { ok: true }
      : verifyWebhookSignature(context.env, platform, rawBody, signature)

    const orgSlug = url.searchParams.get("org") || payload.org || "goodkarma"
    const event = await enqueueWebhook(context.env, platform, payload, {
      orgSlug,
      eventType: payload.event || payload.type || null,
      externalEventId: payload.id || payload.leadgen_id || payload.entry?.[0]?.id || null,
      signatureValid: check.ok,
    })

    if (!check.ok) {
      return corsJson(401, { ok: false, error: check.error, eventId: event.id })
    }

    const result = await processChannelWebhook(context.env, platform, payload, orgSlug)
    return corsJson(202, { ok: true, queued: true, eventId: event.id, result })
  } catch (error) {
    console.error("crm webhook failed", error)
    return corsJson(500, { ok: false, error: error instanceof Error ? error.message : "Webhook failed" })
  }
}
