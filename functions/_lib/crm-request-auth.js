import { corsJson } from "./crm-db.js"
import { authErrorStatus, requireOrgAccess, requireUser } from "./crm-auth.js"

/** Guard a Pages Function handler: require JWT + org membership. */
export async function withOrgAuth(context, handler) {
  if (context.request.method === "OPTIONS") return corsJson(204, {})
  try {
    const url = new URL(context.request.url)
    const slug = String(url.searchParams.get("org") || "").trim()
    if (!slug) {
      return corsJson(400, { ok: false, error: "org (workspace id) required" })
    }
    const access = await requireOrgAccess(context.request, context.env || {}, slug)
    return await handler({ ...context, access, url, slug: access.org.slug })
  } catch (error) {
    const status = authErrorStatus(error)
    if (status === 401 || status === 403 || status === 404) {
      return corsJson(status, {
        ok: false,
        error: error instanceof Error ? error.message : "Forbidden",
      })
    }
    throw error
  }
}

export async function withUserAuth(context, handler) {
  if (context.request.method === "OPTIONS") return corsJson(204, {})
  try {
    const user = await requireUser(context.request, context.env || {})
    return await handler({ ...context, user })
  } catch (error) {
    const status = authErrorStatus(error)
    return corsJson(status, {
      ok: false,
      error: error instanceof Error ? error.message : "Unauthorized",
    })
  }
}
