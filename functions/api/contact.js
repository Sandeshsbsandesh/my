import {
  mailError,
  submitContactInquiry,
} from "../_lib/contact-inquiry.js"
import { sendSmtp } from "../_lib/smtp-cloudflare.js"

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  })
}

export async function onRequest(context) {
  if (context.request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "access-control-allow-origin": "*",
        "access-control-allow-methods": "POST,OPTIONS",
        "access-control-allow-headers": "content-type",
      },
    })
  }

  if (context.request.method !== "POST") {
    return json(405, { ok: false, error: "Use POST" })
  }

  const length = Number(context.request.headers.get("content-length") || 0)
  if (length > 20_000) return json(413, { ok: false, error: "Too large" })

  let payload
  try {
    payload = await context.request.json()
  } catch {
    return json(400, { ok: false, error: "Invalid request" })
  }

  try {
    const result = await submitContactInquiry(context.env || {}, payload, async ({ subject, text, replyTo }) => {
      await sendSmtp({ subject, text, replyTo })
    })
    return json(200, { ok: true, id: result.id || null })
  } catch (error) {
    const status = error?.status && Number.isFinite(error.status) ? error.status : 502
    return json(status, {
      ok: false,
      error: error instanceof Error ? error.message : mailError(error),
    })
  }
}
