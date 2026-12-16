import { sqlClient } from "./crm-db.js"
import { resolveOrg } from "./crm-service.js"

const MAX_LOGO_CHARS = 700_000 // ~500KB binary as data URL

function cleanText(value, max = 500) {
  return String(value || "")
    .trim()
    .slice(0, max)
}

function normalizeBranding(raw = {}, { strict = false } = {}) {
  const logoUrl = cleanText(raw.logoUrl, MAX_LOGO_CHARS)
  if (strict) {
    if (logoUrl.startsWith("data:") && logoUrl.length > MAX_LOGO_CHARS) {
      throw new Error("Logo is too large — use a smaller image (under ~500KB)")
    }
    if (logoUrl && !/^https?:\/\//i.test(logoUrl) && !logoUrl.startsWith("data:image/")) {
      throw new Error("Logo must be an image URL or uploaded image file")
    }
  }
  return {
    logoUrl,
    website: cleanText(raw.website, 500),
    email: cleanText(raw.email, 200),
    phone: cleanText(raw.phone, 60),
    address: cleanText(raw.address, 400),
    city: cleanText(raw.city, 120),
    state: cleanText(raw.state, 120),
    country: cleanText(raw.country, 120),
    tagline: cleanText(raw.tagline, 240),
    about: cleanText(raw.about, 2000),
  }
}

function publicProfile(row) {
  const branding = normalizeBranding(row.branding_json || {})
  return {
    id: row.slug,
    name: row.name,
    slug: row.slug,
    timezone: row.timezone || "Asia/Kolkata",
    branding,
    updatedAt: row.updated_at,
  }
}

function firstNonEmpty(...values) {
  for (const value of values) {
    const cleaned = String(value || "").trim()
    if (cleaned) return cleaned
  }
  return ""
}

export async function getWorkspaceProfile(env = {}, slug, orgHint = null) {
  const sql = sqlClient(env)
  const org = orgHint?.id ? orgHint : await resolveOrg(sql, slug)
  const rows = await sql`
    select id, name, slug, timezone, branding_json, updated_at
    from organizations
    where id = ${org.id}
    limit 1
  `
  if (!rows[0]) throw new Error("Workspace not found")

  const profile = publicProfile(rows[0])
  // Fill empty profile fields from Creators brand kit when present.
  const kits = await sql`
    select brand_name, logo_url, tone, audience, objectives, instagram, facebook, youtube, linkedin
    from brand_kits
    where organization_id = ${org.id}
    limit 1
  `
  const kit = kits[0]
  if (kit) {
    const aboutBits = [kit.audience, kit.objectives, kit.tone].map((v) => String(v || "").trim()).filter(Boolean)
    profile.branding = {
      ...profile.branding,
      logoUrl: firstNonEmpty(profile.branding.logoUrl, kit.logo_url),
      tagline: firstNonEmpty(profile.branding.tagline, kit.brand_name),
      about: firstNonEmpty(profile.branding.about, aboutBits.join(" · ")),
    }
  }

  return { profile }
}

export async function updateWorkspaceProfile(env = {}, payload = {}, slug, orgHint = null) {
  const sql = sqlClient(env)
  const org = orgHint?.id ? orgHint : await resolveOrg(sql, slug)
  const name = cleanText(payload.name, 120)
  if (!name) throw new Error("Workspace name is required")
  const timezone = cleanText(payload.timezone, 80) || "Asia/Kolkata"
  const branding = normalizeBranding(payload.branding || {}, { strict: true })

  const rows = await sql`
    update organizations
    set
      name = ${name},
      timezone = ${timezone},
      branding_json = ${JSON.stringify(branding)}::jsonb,
      updated_at = now()
    where id = ${org.id}
    returning id, name, slug, timezone, branding_json, updated_at
  `
  if (!rows[0]) throw new Error("Workspace not found")
  return { profile: publicProfile(rows[0]) }
}
