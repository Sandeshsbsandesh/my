import { corsJson, sqlClient } from "../../_lib/crm-db.js"
import {
  authErrorStatus,
  createWorkspaceForUser,
  listWorkspacesForUser,
  requireUser,
} from "../../_lib/crm-auth.js"

export async function onRequest(context) {
  if (context.request.method === "OPTIONS") return corsJson(204, {})
  const env = context.env || {}

  try {
    const sql = sqlClient(env)
    const user = await requireUser(context.request, env)

    if (context.request.method === "GET") {
      const workspaces = await listWorkspacesForUser(sql, user, env)
      return corsJson(200, {
        ok: true,
        workspaces: workspaces.map((w) => {
          const branding =
            w.branding_json && typeof w.branding_json === "object" ? w.branding_json : {}
          return {
            id: w.slug,
            name: w.name,
            slug: w.slug,
            role: w.role,
            timezone: w.timezone || "Asia/Kolkata",
            logoUrl: typeof branding.logoUrl === "string" ? branding.logoUrl : "",
            websiteUrl: typeof branding.website === "string" ? branding.website : "",
            createdAt: w.created_at,
          }
        }),
      })
    }

    if (context.request.method === "POST") {
      const body = await context.request.json().catch(() => ({}))
      const workspace = await createWorkspaceForUser(sql, user, String(body.name || ""))
      return corsJson(200, {
        ok: true,
        workspace: {
          id: workspace.slug,
          name: workspace.name,
          slug: workspace.slug,
          role: workspace.role,
        },
      })
    }

    return corsJson(405, { ok: false, error: "Use GET or POST" })
  } catch (error) {
    console.error("crm workspaces failed", error)
    const status = authErrorStatus(error)
    return corsJson(status, {
      ok: false,
      error: error instanceof Error ? error.message : "Workspaces failed",
    })
  }
}
