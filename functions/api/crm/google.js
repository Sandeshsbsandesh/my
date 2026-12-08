import { corsJson } from "../../_lib/crm-db.js"
import { getGoogleInsights } from "../../_lib/crm-channels.js"

export async function onRequest(context) {
  if (context.request.method === "OPTIONS") return corsJson(204, {})
  if (context.request.method !== "GET") return corsJson(405, { ok: false, error: "Use GET" })

  try {
    const url = new URL(context.request.url)
    const slug = url.searchParams.get("org") || "goodkarma"
    const data = await getGoogleInsights(context.env, slug)
    return corsJson(200, { ok: true, ...data })
  } catch (error) {
    console.error("crm google failed", error)
    return corsJson(500, { ok: false, error: error instanceof Error ? error.message : "Google failed" })
  }
}
