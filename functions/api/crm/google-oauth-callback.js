import { connectIntegration } from "../../_lib/crm-integrations.js"
import {
  completeGoogleOAuth,
  googleOAuthConfigured,
  googleOAuthFailureRedirect,
} from "../../_lib/crm-google-oauth.js"

function htmlRedirect(url) {
  const href = String(url || "/crm?nav=plugins")
  const attr = href
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
  // 302 + Location for normal browsers; HTML body as fallback if Location is dropped.
  return new Response(
    `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=${attr}"><title>Redirecting…</title></head><body><p>Connected. <a href="${attr}">Continue to Plugins</a></p><script>location.replace(${JSON.stringify(href)})</script></body></html>`,
    {
      status: 302,
      headers: {
        location: href,
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store",
      },
    },
  )
}

function htmlError(message) {
  const msg = String(message || "OAuth failed").replace(/[<>&]/g, "")
  return new Response(
    `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Connect failed</title>
  <style>
    body{margin:0;min-height:100vh;display:grid;place-items:center;font-family:ui-sans-serif,system-ui,sans-serif;background:#0f1115;color:#f4f4f5}
    .card{width:min(28rem,calc(100vw - 2rem));border:1px solid #2a2e37;border-radius:1rem;background:#171a21;padding:1.25rem 1.35rem}
    h1{margin:0 0 .35rem;font-size:1.1rem}
    p{margin:0;color:#a1a1aa;font-size:.875rem;line-height:1.45}
    a{display:inline-flex;margin-top:1rem;padding:.55rem .9rem;border-radius:.7rem;background:#f04420;color:#fff;text-decoration:none;font-size:.8rem;font-weight:600}
  </style>
</head>
<body>
  <div class="card">
    <h1>Couldn’t connect Google</h1>
    <p>${msg}</p>
    <a href="/crm?nav=plugins">Back to Plugins</a>
  </div>
</body>
</html>`,
    {
      status: 400,
      headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
    },
  )
}

/** Google OAuth callback — path has no query (avoids redirect_uri_mismatch). */
export async function onRequest(context) {
  const { request, env } = context
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204 })
  }
  if (request.method !== "GET") {
    return htmlError("Use GET for OAuth callback")
  }

  const url = new URL(request.url)
  const code = url.searchParams.get("code") || ""
  const state = url.searchParams.get("state") || ""
  const err = url.searchParams.get("error")
  const errDesc = url.searchParams.get("error_description") || ""

  try {
    if (err) {
      return htmlRedirect(
        googleOAuthFailureRedirect(env || {}, {
          state,
          error: err,
          errorDescription: errDesc || undefined,
          requestUrl: request.url,
        }),
      )
    }

    if (!googleOAuthConfigured(env || {})) {
      return htmlRedirect(
        googleOAuthFailureRedirect(env || {}, {
          state,
          error: "not_configured",
          errorDescription: "Google OAuth is not configured on the server.",
          requestUrl: request.url,
        }),
      )
    }

    if (!code || !state) {
      return htmlRedirect(
        googleOAuthFailureRedirect(env || {}, {
          state,
          error: "missing_code",
          errorDescription: "Missing OAuth code or state.",
          requestUrl: request.url,
        }),
      )
    }

    const result = await completeGoogleOAuth(env || {}, {
      code,
      state,
      requestUrl: request.url,
    })
    await connectIntegration(
      env || {},
      result.provider,
      { credentials: result.credentials, allowDemo: false },
      result.org,
    )
    return htmlRedirect(result.redirectTo)
  } catch (error) {
    console.error("google oauth callback failed", error)
    return htmlRedirect(
      googleOAuthFailureRedirect(env || {}, {
        state,
        error: "callback_failed",
        errorDescription: error instanceof Error ? error.message : "OAuth callback failed",
        requestUrl: request.url,
      }),
    )
  }
}
