import { neon, neonConfig } from "@neondatabase/serverless"

// Reuse HTTP connections across queries in one Worker invocation.
neonConfig.fetchConnectionCache = true

export function getDatabaseUrl(env = {}) {
  // Prefer pooled URL on Cloudflare — unpooled is for migrations only.
  return (
    env.DATABASE_URL ||
    process.env.DATABASE_URL ||
    env.DATABASE_URL_UNPOOLED ||
    process.env.DATABASE_URL_UNPOOLED ||
    ""
  )
}

export function sqlClient(env = {}) {
  const url = getDatabaseUrl(env)
  if (!url) throw new Error("DATABASE_URL is not configured")
  return neon(url)
}

export function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  })
}

export function corsJson(status, body, origin = "*") {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "access-control-allow-origin": origin,
      "access-control-allow-headers": "content-type, authorization, x-cron-secret",
      "access-control-allow-methods": "GET,POST,OPTIONS",
    },
  })
}
