import { corsJson } from "../../_lib/crm-db.js"
import { withOrgAuth } from "../../_lib/crm-request-auth.js"
import { createSocialPost, listSocialPosts, reviewSocialPost } from "../../_lib/crm-channels.js"

export async function onRequest(context) {
  return withOrgAuth(context, async ({ request, env, slug, url }) => {
    const action = url.searchParams.get("action") || ""
    const postId = url.searchParams.get("id") || ""
    try {
      if (request.method === "GET") {
        const data = await listSocialPosts(env, slug, url.searchParams.get("limit") || "40")
        return corsJson(200, { ok: true, ...data })
      }

      if (request.method === "POST") {
        const payload = await request.json().catch(() => ({}))
        if (action === "approve" || action === "reject" || action === "publish") {
          if (!postId) return corsJson(400, { ok: false, error: "id required" })
          const post = await reviewSocialPost(env, postId, action, payload, slug)
          return corsJson(200, { ok: true, post })
        }
        const post = await createSocialPost(env, payload, slug)
        return corsJson(201, { ok: true, post })
      }

      return corsJson(405, { ok: false, error: "Use GET or POST" })
    } catch (error) {
      console.error("crm social failed", error)
      return corsJson(400, { ok: false, error: error instanceof Error ? error.message : "Social failed" })
    }
  })
}
