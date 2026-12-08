import { corsJson } from "../../_lib/crm-db.js"
import { listOccasions } from "../../_lib/crm-occasions.js"

export async function onRequest(context) {
  if (context.request.method === "OPTIONS") return corsJson(204, {})
  if (context.request.method !== "GET") return corsJson(405, { ok: false, error: "Use GET" })

  try {
    const url = new URL(context.request.url)
    const year = url.searchParams.get("year") || String(new Date().getFullYear())
    const country = url.searchParams.get("country") || "IN"
    const region = url.searchParams.get("region") || "KA"
    const data = await listOccasions(year, country, region)
    return corsJson(200, { ok: true, ...data })
  } catch (error) {
    console.error("crm occasions failed", error)
    return corsJson(500, { ok: false, error: error instanceof Error ? error.message : "Occasions failed" })
  }
}
