import { corsJson } from "../../_lib/crm-db.js"
import { getOverview } from "../../_lib/crm-service.js"

export async function onRequest(context) {
  if (context.request.method === "OPTIONS") return corsJson(204, {})
  if (context.request.method !== "GET") return corsJson(405, { ok: false, error: "Use GET" })

  try {
    const url = new URL(context.request.url)
    const slug = url.searchParams.get("org") || "goodkarma"
    const name = url.searchParams.get("orgName") || ""
    const data = await getOverview(context.env, slug, name ? { name } : {})
    return corsJson(200, { ok: true, ...data })
  } catch (error) {
    console.error("crm overview failed", error)
    return corsJson(500, { ok: false, error: error instanceof Error ? error.message : "Overview failed" })
  }
}
