import { corsJson } from "../../_lib/crm-db.js"
import { listJobs } from "../../_lib/crm-service.js"

export async function onRequest(context) {
  if (context.request.method === "OPTIONS") return corsJson(204, {})
  if (context.request.method !== "GET") return corsJson(405, { ok: false, error: "Use GET" })

  try {
    const url = new URL(context.request.url)
    const slug = url.searchParams.get("org") || "goodkarma"
    const status = url.searchParams.get("status") || "pending"
    const limit = url.searchParams.get("limit") || "50"
    const data = await listJobs(context.env, slug, status, limit)
    return corsJson(200, { ok: true, ...data })
  } catch (error) {
    console.error("crm jobs failed", error)
    return corsJson(500, { ok: false, error: error instanceof Error ? error.message : "Jobs failed" })
  }
}
