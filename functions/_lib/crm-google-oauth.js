import { createHash, createHmac, randomBytes } from "node:crypto"

const GOOGLE_AUTH = "https://accounts.google.com/o/oauth2/v2/auth"
const GOOGLE_TOKEN = "https://oauth2.googleapis.com/token"
const GOOGLE_USERINFO = "https://www.googleapis.com/oauth2/v3/userinfo"

const PROVIDER_SCOPES = {
  gmail: [
    "openid",
    "https://www.googleapis.com/auth/userinfo.email",
    "https://www.googleapis.com/auth/gmail.readonly",
    "https://www.googleapis.com/auth/gmail.compose",
    "https://www.googleapis.com/auth/gmail.modify",
  ],
  google_calendar: [
    "openid",
    "https://www.googleapis.com/auth/userinfo.email",
    "https://www.googleapis.com/auth/calendar",
    "https://www.googleapis.com/auth/calendar.events",
  ],
}

function envValue(env, key, fallback = "") {
  return String(env?.[key] || process.env[key] || fallback).trim()
}

export function googleOAuthConfigured(env = {}) {
  return Boolean(envValue(env, "GOOGLE_OAUTH_CLIENT_ID") && envValue(env, "GOOGLE_OAUTH_CLIENT_SECRET"))
}

export function isGoogleOAuthProvider(provider) {
  return Object.prototype.hasOwnProperty.call(PROVIDER_SCOPES, provider)
}

function b64url(buf) {
  return Buffer.from(buf)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "")
}

function fromB64url(str) {
  const pad = str.length % 4 === 0 ? "" : "=".repeat(4 - (str.length % 4))
  return Buffer.from(String(str).replace(/-/g, "+").replace(/_/g, "/") + pad, "base64")
}

function signingSecret(env) {
  return (
    envValue(env, "AUTH_SECRET") ||
    envValue(env, "INTEGRATION_TOKEN_SECRET") ||
    envValue(env, "CRM_CRON_SECRET") ||
    "dev-only-change-me"
  )
}

function signState(env, payload) {
  const body = b64url(JSON.stringify(payload))
  const sig = b64url(createHmac("sha256", signingSecret(env)).update(body).digest())
  return `${body}.${sig}`
}

function verifyState(env, state) {
  const raw = String(state || "")
  const i = raw.lastIndexOf(".")
  if (i <= 0) throw new Error("Invalid OAuth state")
  const body = raw.slice(0, i)
  const sig = raw.slice(i + 1)
  const expect = b64url(createHmac("sha256", signingSecret(env)).update(body).digest())
  if (sig !== expect) throw new Error("OAuth state signature mismatch")
  const payload = JSON.parse(fromB64url(body).toString("utf8"))
  if (!payload?.exp || Date.now() > Number(payload.exp)) throw new Error("OAuth state expired")
  return payload
}

/** Best-effort read of signed state (for error redirects). Never throws. */
export function peekGoogleOAuthState(env, state) {
  try {
    return verifyState(env, state)
  } catch {
    try {
      const raw = String(state || "")
      const i = raw.lastIndexOf(".")
      if (i <= 0) return null
      return JSON.parse(fromB64url(raw.slice(0, i)).toString("utf8"))
    } catch {
      return null
    }
  }
}

/** Build CRM redirect when Google (or our callback) fails. */
export function googleOAuthFailureRedirect(env, { state, error, errorDescription, requestUrl } = {}) {
  const peeked = peekGoogleOAuthState(env, state)
  const returnTo = String(peeked?.returnTo || "/crm?nav=plugins").slice(0, 240)
  const origin = (() => {
    try {
      return new URL(requestUrl || "http://localhost:5173").origin
    } catch {
      return "http://localhost:5173"
    }
  })()
  const dest = new URL(returnTo, origin)
  dest.searchParams.set("nav", dest.searchParams.get("nav") || "plugins")
  dest.searchParams.set("oauth_error", String(error || "access_denied").slice(0, 80))
  if (errorDescription) {
    dest.searchParams.set("oauth_error_description", String(errorDescription).slice(0, 280))
  }
  if (peeked?.provider) {
    dest.searchParams.set("oauth_provider", String(peeked.provider).slice(0, 40))
  }
  return `${dest.pathname}${dest.search}${dest.hash}`
}

function pkcePair() {
  const verifier = b64url(randomBytes(32))
  const challenge = b64url(createHash("sha256").update(verifier).digest())
  return { verifier, challenge }
}

export function resolveGoogleRedirectUri(env, requestUrl) {
  const configured = envValue(env, "GOOGLE_OAUTH_REDIRECT_URI")
  if (configured) return configured
  const u = new URL(requestUrl)
  // Prefer browser Host when vite proxy used a bare http://localhost (no :5173).
  let origin = u.origin
  if (origin === "http://localhost" || origin === "https://localhost") {
    origin = `${u.protocol}//localhost:5173`
  }
  // No query string — Google redirect URIs must match exactly.
  return `${origin}/api/crm/google-oauth-callback`
}

/** Build Google account-chooser URL (Claude-style OAuth). */
export function buildGoogleOAuthStart(env, { provider, orgSlug, returnTo, requestUrl }) {
  if (!googleOAuthConfigured(env)) {
    throw new Error("Google OAuth is not configured. Set GOOGLE_OAUTH_CLIENT_ID and GOOGLE_OAUTH_CLIENT_SECRET.")
  }
  if (!isGoogleOAuthProvider(provider)) {
    throw new Error(`Provider ${provider} does not support Google OAuth redirect`)
  }
  const slug = String(orgSlug || "").trim()
  if (!slug) throw new Error("org required")

  const { verifier, challenge } = pkcePair()
  const redirectUri = resolveGoogleRedirectUri(env, requestUrl)
  const state = signState(env, {
    org: slug,
    provider,
    returnTo: String(returnTo || "/crm?nav=plugins").slice(0, 240),
    verifier,
    exp: Date.now() + 15 * 60 * 1000,
    nonce: b64url(randomBytes(12)),
  })

  const params = new URLSearchParams({
    access_type: "offline",
    client_id: envValue(env, "GOOGLE_OAUTH_CLIENT_ID"),
    code_challenge: challenge,
    code_challenge_method: "S256",
    prompt: "consent",
    redirect_uri: redirectUri,
    response_type: "code",
    scope: PROVIDER_SCOPES[provider].join(" "),
    state,
  })

  return {
    url: `${GOOGLE_AUTH}?${params.toString()}`,
    redirectUri,
  }
}

async function exchangeCode(env, { code, verifier, redirectUri }) {
  const body = new URLSearchParams({
    client_id: envValue(env, "GOOGLE_OAUTH_CLIENT_ID"),
    client_secret: envValue(env, "GOOGLE_OAUTH_CLIENT_SECRET"),
    code: String(code || ""),
    code_verifier: String(verifier || ""),
    grant_type: "authorization_code",
    redirect_uri: redirectUri,
  })
  const response = await fetch(GOOGLE_TOKEN, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body,
  })
  const json = await response.json().catch(() => ({}))
  if (!response.ok || !json.access_token) {
    throw new Error(json.error_description || json.error || "Google token exchange failed")
  }
  return json
}

async function fetchGoogleEmail(accessToken) {
  const response = await fetch(GOOGLE_USERINFO, {
    headers: { authorization: `Bearer ${accessToken}` },
  })
  const json = await response.json().catch(() => ({}))
  if (!response.ok) return ""
  return String(json.email || "").trim()
}

export async function completeGoogleOAuth(env, { code, state, requestUrl }) {
  const payload = verifyState(env, state)
  const redirectUri = resolveGoogleRedirectUri(env, requestUrl)
  const tokens = await exchangeCode(env, {
    code,
    verifier: payload.verifier,
    redirectUri,
  })
  if (!tokens.refresh_token) {
    throw new Error(
      "Google did not return a refresh token. Revoke app access at myaccount.google.com/permissions and connect again.",
    )
  }

  const email = await fetchGoogleEmail(tokens.access_token)
  const credentials = {
    clientId: envValue(env, "GOOGLE_OAUTH_CLIENT_ID"),
    clientSecret: envValue(env, "GOOGLE_OAUTH_CLIENT_SECRET"),
    refreshToken: tokens.refresh_token,
    accountName: email || payload.provider,
  }
  if (payload.provider === "google_calendar") {
    credentials.calendarId = "primary"
  }

  const returnTo = payload.returnTo || "/crm?nav=plugins"
  const dest = new URL(returnTo, new URL(requestUrl).origin)
  dest.searchParams.set("connected", payload.provider)
  dest.searchParams.set("nav", dest.searchParams.get("nav") || "plugins")
  return {
    redirectTo: `${dest.pathname}${dest.search}${dest.hash}`,
    provider: payload.provider,
    org: payload.org,
    email,
    credentials,
  }
}
