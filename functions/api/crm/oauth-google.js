import { corsJson } from "../../_lib/crm-db.js"
import { withOrgAuth } from "../../_lib/crm-request-auth.js"
import {
  buildGoogleOAuthStart,
  googleOAuthConfigured,
} from "../../_lib/crm-google-oauth.js"

function htmlError(message) {
  const msg = String(message || "OAuth failed")
  return new Response(
    `<!doctype html><title>Connect failed</title><p>${msg.replace(/[<>&]/g, "")}</p><p><a href="/crm?nav=plugins">Back to Plugins</a></p>`,
    {
      status: 400,
      headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
    },
  )
}

/** Start Google OAuth (Claude-style account chooser). Callback is /api/crm/google-oauth-callback. */
export async function onRequest(context) {
  const { request, env } = context
  const url = new URL(request.url)
  const action = url.searchParams.get("action") || "start"

  if (request.method === "OPTIONS") return corsJson(204, {})

  if (action === "callback") {
    return htmlError(
      "Update Google Console redirect URI to /api/crm/google-oauth-callback (no ?action=).",
    )
  }

  if (action === "start" || action === "") {
    return withOrgAuth(context, async ({ slug, url: authUrl }) => {
      try {
        if (!googleOAuthConfigured(env || {})) {
          return corsJson(503, {
            ok: false,
            error:
              "Google OAuth not configured. Add GOOGLE_OAUTH_CLIENT_ID and GOOGLE_OAUTH_CLIENT_SECRET, then set redirect URI to /api/crm/google-oauth-callback",
          })
        }
        const provider = authUrl.searchParams.get("provider") || "gmail"
        const returnTo = authUrl.searchParams.get("returnTo") || "/crm?nav=plugins"
        const started = buildGoogleOAuthStart(env || {}, {
          provider,
          orgSlug: slug,
          returnTo,
          requestUrl: request.url,
        })
        return corsJson(200, { ok: true, url: started.url, redirectUri: started.redirectUri })
      } catch (error) {
        console.error("google oauth start failed", error)
        const message = error instanceof Error ? error.message : "OAuth start failed"
        return corsJson(400, { ok: false, error: message })
      }
    })
  }

  return corsJson(400, { ok: false, error: "Use action=start" })
}
