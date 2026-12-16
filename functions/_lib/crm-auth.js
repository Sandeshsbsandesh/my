import { SignJWT, jwtVerify } from "jose"
import { sqlClient } from "./crm-db.js"

const OTP_TTL_MS = 10 * 60 * 1000
const TOKEN_TTL = "7d"

function envValue(env = {}, key, fallback = "") {
  return env?.[key] || process.env[key] || fallback
}

/** Default platform admin — override with AUTH_ADMIN_EMAILS (comma-separated). */
export const DEFAULT_ADMIN_EMAIL = "sandeshsb0219@gmail.com"

export function platformAdminEmails(env = {}) {
  const raw = envValue(env, "AUTH_ADMIN_EMAILS", DEFAULT_ADMIN_EMAIL)
  const list = String(raw)
    .split(/[,;\s]+/)
    .map((email) => email.toLowerCase().trim())
    .filter(Boolean)
  return list.length ? list : [DEFAULT_ADMIN_EMAIL]
}

export function isPlatformAdmin(email, env = {}) {
  const normalized = String(email || "")
    .toLowerCase()
    .trim()
  if (!normalized) return false
  return platformAdminEmails(env).includes(normalized)
}

export function inviteOnlyEnabled(env = {}) {
  const raw = envValue(env, "AUTH_INVITE_ONLY", "1")
  return raw !== "0" && raw !== "false" && raw !== "off"
}

function authSecret(env = {}) {
  const secret = envValue(env, "AUTH_SECRET") || envValue(env, "INTEGRATION_TOKEN_SECRET")
  if (!secret || secret.length < 16) {
    throw new Error("AUTH_SECRET (or INTEGRATION_TOKEN_SECRET) must be set (16+ chars)")
  }
  return new TextEncoder().encode(secret)
}

function slugify(name) {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40)
}

function bytesToHex(bytes) {
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("")
}

function hexToBytes(hex) {
  const out = new Uint8Array(hex.length / 2)
  for (let i = 0; i < out.length; i++) out[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16)
  return out
}

function timingSafeEqualHex(a, b) {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

async function sha256Hex(value) {
  const data = new TextEncoder().encode(value)
  const digest = await crypto.subtle.digest("SHA-256", data)
  return bytesToHex(new Uint8Array(digest))
}

async function derivePasswordHash(password, saltHex) {
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  )
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: hexToBytes(saltHex),
      // Cloudflare Workers/Pages Web Crypto caps PBKDF2 at 100_000.
      iterations: 100_000,
      hash: "SHA-256",
    },
    keyMaterial,
    256,
  )
  return bytesToHex(new Uint8Array(bits))
}

export async function hashPassword(password) {
  const salt = bytesToHex(crypto.getRandomValues(new Uint8Array(16)))
  const hash = await derivePasswordHash(password, salt)
  return `pbkdf2$${salt}$${hash}`
}

export async function verifyPassword(password, stored) {
  if (!stored || !stored.startsWith("pbkdf2$")) return false
  const [, salt, hash] = stored.split("$")
  if (!salt || !hash) return false
  const next = await derivePasswordHash(password, salt)
  return timingSafeEqualHex(hash, next)
}

function otpMaterial(email, code) {
  return `${email.toLowerCase().trim()}:${code}`
}

export function bearerToken(request) {
  const header = request.headers.get("authorization") || ""
  if (!header.toLowerCase().startsWith("bearer ")) return ""
  return header.slice(7).trim()
}

export async function signUserToken(env, user) {
  const email = user.email || ""
  return new SignJWT({
    sub: user.id,
    email,
    name: user.name || "",
    isAdmin: isPlatformAdmin(email, env),
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(TOKEN_TTL)
    .sign(authSecret(env))
}

export async function verifyUserToken(env, token) {
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, authSecret(env))
    if (!payload.sub) return null
    const email = String(payload.email || "")
    return {
      id: String(payload.sub),
      email,
      name: String(payload.name || ""),
      isAdmin: Boolean(payload.isAdmin) || isPlatformAdmin(email, env),
    }
  } catch {
    return null
  }
}

export async function requireAdmin(request, env = {}) {
  const user = await requireUser(request, env)
  if (!isPlatformAdmin(user.email, env)) {
    const err = new Error("Forbidden — platform admin only")
    err.status = 403
    throw err
  }
  return user
}

export async function requireUser(request, env = {}) {
  const user = await verifyUserToken(env, bearerToken(request))
  if (!user) {
    const err = new Error("Unauthorized")
    err.status = 401
    throw err
  }
  return user
}

export async function findUserByEmail(sql, email) {
  const rows = await sql`
    select id, email, name, password_hash, created_at
    from app_users
    where lower(email) = ${email.toLowerCase().trim()}
    limit 1
  `
  return rows[0] || null
}

export async function createUser(sql, { email, name, password }) {
  const passwordHash = password ? await hashPassword(password) : null
  const rows = await sql`
    insert into app_users (email, name, password_hash)
    values (${email.toLowerCase().trim()}, ${name || ""}, ${passwordHash})
    returning id, email, name, created_at
  `
  return rows[0]
}

async function uniqueOrgSlug(sql, preferred) {
  let slug = slugify(preferred) || `ws-${Date.now()}`
  const base = slug
  let n = 2
  while (true) {
    const clash = await sql`select id from organizations where slug = ${slug} limit 1`
    if (!clash[0]) return slug
    slug = `${base}-${n}`
    n += 1
  }
}

async function insertEmptyOrg(sql, name, slug) {
  const orgs = await sql`
    insert into organizations (name, slug, timezone)
    values (${name}, ${slug}, 'Asia/Kolkata')
    returning id, name, slug
  `
  const org = orgs[0]
  await sql`
    insert into sales_pipelines (organization_id, name, stages_json, is_default)
    select
      ${org.id},
      'Default pipeline',
      '["new_lead","contacted","replied","meeting","proposal","won","lost","recycle"]'::jsonb,
      true
    where not exists (
      select 1 from sales_pipelines sp
      where sp.organization_id = ${org.id} and sp.is_default = true
    )
  `
  return org
}

export async function ensureUserWorkspace(sql, user, preferredName = "") {
  const existing = await sql`
    select o.id, o.name, o.slug, m.role
    from organization_members m
    join organizations o on o.id = m.organization_id
    where m.user_id = ${user.id}
    order by m.created_at asc
    limit 1
  `
  if (existing[0]) return existing[0]

  const baseName = (preferredName || user.name || user.email.split("@")[0] || "Workspace").trim()
  const slug = await uniqueOrgSlug(sql, baseName)
  const org = await insertEmptyOrg(sql, baseName, slug)
  await sql`
    insert into organization_members (organization_id, user_id, role)
    values (${org.id}, ${user.id}, 'owner')
  `
  return { ...org, role: "owner" }
}

export async function listUserWorkspaces(sql, userId) {
  return sql`
    select o.id, o.name, o.slug, o.timezone, o.branding_json, m.role, m.created_at
    from organization_members m
    join organizations o on o.id = m.organization_id
    where m.user_id = ${userId}
    order by m.created_at asc
  `
}

/** Platform admin sees every organisation (not only memberships). */
export async function listAllWorkspaces(sql) {
  return sql`
    select
      o.id,
      o.name,
      o.slug,
      o.timezone,
      o.branding_json,
      'admin'::text as role,
      o.created_at
    from organizations o
    order by o.created_at asc
  `
}

export async function listWorkspacesForUser(sql, user, env = {}) {
  if (isPlatformAdmin(user.email, env)) {
    return listAllWorkspaces(sql)
  }
  return listUserWorkspaces(sql, user.id)
}

export async function listOrgMembers(sql, organizationId) {
  return sql`
    select
      u.id,
      u.email,
      u.name,
      m.role,
      m.created_at
    from organization_members m
    join app_users u on u.id = m.user_id
    where m.organization_id = ${organizationId}
    order by m.created_at asc
  `
}

const MEMBER_ROLES = new Set(["owner", "member", "admin"])

export function normalizeMemberRole(role) {
  const cleaned = String(role || "member").trim().toLowerCase()
  return MEMBER_ROLES.has(cleaned) ? cleaned : "member"
}

export async function updateOrgMember(sql, organizationId, userId, { name, role }) {
  const members = await sql`
    select m.user_id, u.email, u.name, m.role
    from organization_members m
    join app_users u on u.id = m.user_id
    where m.organization_id = ${organizationId} and m.user_id = ${userId}
    limit 1
  `
  if (!members[0]) {
    const err = new Error("Member not found in this workspace")
    err.status = 404
    throw err
  }

  let nextName = members[0].name
  if (typeof name === "string") {
    nextName = name.trim()
    await sql`update app_users set name = ${nextName} where id = ${userId}`
  }

  let nextRole = members[0].role
  if (role != null && role !== "") {
    nextRole = normalizeMemberRole(role)
    await sql`
      update organization_members
      set role = ${nextRole}
      where organization_id = ${organizationId} and user_id = ${userId}
    `
  }

  return {
    id: userId,
    email: members[0].email,
    name: nextName || "",
    role: nextRole,
  }
}

export async function removeOrgMember(sql, organizationId, userId) {
  const removed = await sql`
    delete from organization_members
    where organization_id = ${organizationId} and user_id = ${userId}
    returning user_id
  `
  if (!removed[0]) {
    const err = new Error("Member not found in this workspace")
    err.status = 404
    throw err
  }
  return { userId }
}

export async function createWorkspaceForUser(sql, user, name) {
  const cleaned = name.trim().replace(/\s+/g, " ")
  if (!cleaned) {
    const err = new Error("Workspace name is required")
    err.status = 400
    throw err
  }
  const slug = await uniqueOrgSlug(sql, cleaned)
  const org = await insertEmptyOrg(sql, cleaned, slug)
  await sql`
    insert into organization_members (organization_id, user_id, role)
    values (${org.id}, ${user.id}, 'owner')
  `
  return { ...org, role: "owner" }
}

export async function assertOrgMember(sql, userId, orgSlug) {
  const rows = await sql`
    select o.id, o.name, o.slug, o.timezone, m.role
    from organizations o
    join organization_members m on m.organization_id = o.id
    where o.slug = ${orgSlug} and m.user_id = ${userId}
    limit 1
  `
  if (!rows[0]) {
    const err = new Error("Forbidden — not a member of this workspace")
    err.status = 403
    throw err
  }
  return rows[0]
}

export async function assertOrgAccess(sql, user, orgSlug, env = {}) {
  const slug = orgSlug || "goodkarma"
  if (isPlatformAdmin(user.email, env)) {
    const rows = await sql`
      select o.id, o.name, o.slug, o.timezone, 'admin'::text as role
      from organizations o
      where o.slug = ${slug}
      limit 1
    `
    if (!rows[0]) {
      const err = new Error("Workspace not found")
      err.status = 404
      throw err
    }
    return rows[0]
  }
  return assertOrgMember(sql, user.id, slug)
}

export async function requireOrgAccess(request, env = {}, orgSlug) {
  const sql = sqlClient(env)
  const user = await requireUser(request, env)
  const org = await assertOrgAccess(sql, user, orgSlug || "goodkarma", env)
  return { sql, user, org }
}

export async function issueOtp(sql, email, purpose = "sign_in") {
  const code = String(Math.floor(100000 + Math.random() * 900000))
  const codeHash = await sha256Hex(otpMaterial(email, code))
  const expires = new Date(Date.now() + OTP_TTL_MS).toISOString()
  await sql`delete from app_otps where email = ${email.toLowerCase().trim()}`
  await sql`
    insert into app_otps (email, code_hash, purpose, expires_at)
    values (${email.toLowerCase().trim()}, ${codeHash}, ${purpose}, ${expires})
  `
  return code
}

export async function consumeOtp(sql, email, code, purpose = "sign_in") {
  const rows = await sql`
    select code_hash, expires_at, purpose
    from app_otps
    where email = ${email.toLowerCase().trim()}
    order by created_at desc
    limit 1
  `
  const row = rows[0]
  if (!row || row.purpose !== purpose) return false
  if (new Date(row.expires_at).getTime() < Date.now()) return false
  const next = await sha256Hex(otpMaterial(email, code))
  const ok = timingSafeEqualHex(row.code_hash, next)
  if (!ok) return false
  await sql`delete from app_otps where email = ${email.toLowerCase().trim()}`
  return true
}

export function publicUser(user, env = {}) {
  const email = user.email || ""
  return {
    id: user.id,
    email,
    name: user.name || "",
    isAdmin: Boolean(user.isAdmin) || isPlatformAdmin(email, env),
  }
}

export function generateInvitePassword(length = 12) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@$%"
  const bytes = crypto.getRandomValues(new Uint8Array(length))
  return [...bytes].map((b) => alphabet[b % alphabet.length]).join("")
}

export async function setUserPassword(sql, userId, password) {
  const passwordHash = await hashPassword(password)
  await sql`
    update app_users
    set password_hash = ${passwordHash}
    where id = ${userId}
  `
}

export function authErrorStatus(error) {
  return error?.status || (String(error?.message || "").startsWith("Unauthorized") ? 401 : 500)
}
