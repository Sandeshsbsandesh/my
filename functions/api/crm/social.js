import { corsJson } from "../../_lib/crm-db.js"
import { createSocialPost, listSocialPosts, reviewSocialPost } from "../../_lib/crm-channels.js"

export async function onRequest(context) {
  if (context.request.method === "OPTIONS") return corsJson(204, {})
  const url = new URL(context.request.url)
  const slug = url.searchParams.get("org") || "goodkarma"
  const action = url.searchParams.get("action") || ""
  const postId = url.searchParams.get("id") || ""

  try {
    if (context.request.method === "GET") {
      const data = await listSocialPosts(context.env, slug, url.searchParams.get("limit") || "40")
      return corsJson(200, { ok: true, ...data })
    }

    if (context.request.method === "POST") {
      const payload = await context.request.json().catch(() => ({}))
      if (action === "approve" || action === "reject" || action === "publish") {
        if (!postId) return corsJson(400, { ok: false, error: "id required" })
        const post = await reviewSocialPost(context.env, postId, action, payload, slug)
        return corsJson(200, { ok: true, post })
      }
      const post = await createSocialPost(context.env, payload, slug)
      return corsJson(201, { ok: true, post })
    }

    return corsJson(405, { ok: false, error: "Use GET or POST" })
  } catch (error) {
    console.error("crm social failed", error)
    return corsJson(400, { ok: false, error: error instanceof Error ? error.message : "Social failed" })
  }
}
