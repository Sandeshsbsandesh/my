import { corsJson, sqlClient } from "../../_lib/crm-db.js"
import {
  assertOrgAccess,
  authErrorStatus,
  consumeOtp,
  createUser,
  DEFAULT_ADMIN_EMAIL,
  ensureUserWorkspace,
  findUserByEmail,
  generateInvitePassword,
  inviteOnlyEnabled,
  isPlatformAdmin,
  issueOtp,
  listOrgMembers,
  listWorkspacesForUser,
  normalizeMemberRole,
  platformAdminEmails,
  publicUser,
  removeOrgMember,
  requireAdmin,
  requireOrgAccess,
  requireUser,
  setUserPassword,
  signUserToken,
  updateOrgMember,
  verifyPassword,
} from "../../_lib/crm-auth.js"
import { sendCrmEmail } from "../../_lib/crm-mail.js"

function jsonError(error) {
  const status = authErrorStatus(error)
  return corsJson(status, {
    ok: false,
    error: error instanceof Error ? error.message : "Auth failed",
  })
}

/** Prefer client origin — Vite proxy rewrites request URL to http://localhost. */
function resolveLoginUrl(request, body = {}) {
  const fromBody = String(body.loginOrigin || body.origin || "").trim().replace(/\/$/, "")
  if (/^https?:\/\//i.test(fromBody)) return `${fromBody}/login`

  const originHeader = String(request.headers?.get?.("origin") || "").trim().replace(/\/$/, "")
  if (/^https?:\/\//i.test(originHeader)) return `${originHeader}/login`

  const referer = String(request.headers?.get?.("referer") || "").trim()
  if (referer) {
    try {
      return `${new URL(referer).origin}/login`
    } catch {
      /* ignore */
    }
  }

  try {
    const origin = new URL(request.url).origin
    if (origin && origin !== "null") return `${origin}/login`
  } catch {
    /* ignore */
  }
  return "/login"
}

async function sessionPayload(env, sql, user) {
  await ensureUserWorkspace(sql, user)
  const token = await signUserToken(env, user)
  return {
    ok: true,
    token,
    user: publicUser(user, env),
  }
}

export async function onRequest(context) {
  if (context.request.method === "OPTIONS") return corsJson(204, {})

  const url = new URL(context.request.url)
  const action = url.searchParams.get("action") || "session"
  const env = context.env || {}

  try {
    const sql = sqlClient(env)

    if (context.request.method === "GET" && action === "config") {
      const admins = platformAdminEmails(env)
      let adminBootstrapNeeded = true
      for (const adminEmail of admins) {
        const row = await findUserByEmail(sql, adminEmail)
        if (row) {
          adminBootstrapNeeded = false
          break
        }
      }
      return corsJson(200, {
        ok: true,
        inviteOnly: inviteOnlyEnabled(env),
        // Only reveal the admin email while bootstrap is still open
        defaultAdminEmail: adminBootstrapNeeded ? admins[0] || DEFAULT_ADMIN_EMAIL : "",
        adminBootstrapNeeded,
      })
    }

    if (context.request.method === "GET" && action === "session") {
      const user = await requireUser(context.request, env)
      const row = await findUserByEmail(sql, user.email)
      if (!row) return corsJson(401, { ok: false, error: "Unauthorized" })
      return corsJson(200, { ok: true, user: publicUser(row, env) })
    }

    if (context.request.method === "GET" && action === "members") {
      const orgSlug = url.searchParams.get("org") || ""
      const { org } = await requireOrgAccess(context.request, env, orgSlug)
      const members = await listOrgMembers(sql, org.id)
      return corsJson(200, {
        ok: true,
        org: { id: org.id, name: org.name, slug: org.slug },
        members: members.map((m) => ({
          id: m.id,
          email: m.email,
          name: m.name || "",
          role: m.role,
          createdAt: m.created_at,
          isAdmin: isPlatformAdmin(m.email, env),
        })),
      })
    }

    if (context.request.method !== "POST") {
      return corsJson(405, { ok: false, error: "Use POST" })
    }

    const body = await context.request.json().catch(() => ({}))

    if (action === "sign-up") {
      const email = String(body.email || "").trim().toLowerCase()
      const password = String(body.password || "")
      const name = String(body.name || "").trim()
      if (!email || !password || password.length < 8) {
        return corsJson(400, { ok: false, error: "Email and password (8+ chars) required" })
      }
      if (inviteOnlyEnabled(env) && !isPlatformAdmin(email, env)) {
        return corsJson(403, {
          ok: false,
          error: "Sign-up is invite-only. Ask the platform admin to send your login.",
        })
      }
      if (isPlatformAdmin(email, env)) {
        // Admin email can only be claimed once (first setup)
        const existingAdmin = await findUserByEmail(sql, email)
        if (existingAdmin) {
          return corsJson(409, {
            ok: false,
            error: "Admin account already exists — sign in instead",
          })
        }
      }
      const existing = await findUserByEmail(sql, email)
      if (existing) return corsJson(409, { ok: false, error: "Account already exists — sign in instead" })
      const user = await createUser(sql, { email, name, password })
      return corsJson(200, await sessionPayload(env, sql, user))
    }

    if (action === "sign-in") {
      const email = String(body.email || "").trim().toLowerCase()
      const password = String(body.password || "")
      const user = await findUserByEmail(sql, email)
      if (!user?.password_hash || !(await verifyPassword(password, user.password_hash))) {
        return corsJson(401, { ok: false, error: "Invalid email or password" })
      }
      return corsJson(200, await sessionPayload(env, sql, user))
    }

    if (action === "send-otp") {
      const email = String(body.email || "").trim().toLowerCase()
      if (!email) return corsJson(400, { ok: false, error: "Email required" })
      let user = await findUserByEmail(sql, email)
      if (!user) {
        if (inviteOnlyEnabled(env) && !isPlatformAdmin(email, env)) {
          return corsJson(403, {
            ok: false,
            error: "No account for this email. Ask the platform admin to invite you.",
          })
        }
        user = await createUser(sql, {
          email,
          name: String(body.name || email.split("@")[0] || "User"),
          password: "",
        })
      }
      const code = await issueOtp(sql, email, "sign_in")
      // Only the exact string "1" enables Dev code. "0" / missing = email only.
      const allowDevCode =
        String(env.AUTH_DEV_RETURN_OTP || process.env.AUTH_DEV_RETURN_OTP || "")
          .trim() === "1"
      try {
        await sendCrmEmail({
          to: email,
          subject: "Your Zebriyo sign-in code",
          text: `Your sign-in code is ${code}. It expires in 10 minutes.`,
          fromName: "Zebriyo",
          copyInbox: false,
        })
      } catch (err) {
        const detail = err instanceof Error ? err.message : String(err || "mail failed")
        console.warn("otp mail failed", detail)
        if (allowDevCode) {
          return corsJson(200, {
            ok: true,
            mailed: false,
            devCode: code,
            message: `Code generated (mail failed: ${detail})`,
          })
        }
        return corsJson(502, {
          ok: false,
          error: `Could not send sign-in email: ${detail}`,
        })
      }
      // Never echo OTP in the response when Dev mode is off (even if mail succeeded).
      return corsJson(200, {
        ok: true,
        mailed: true,
        message: "Code sent",
      })
    }

    if (action === "verify-otp") {
      const email = String(body.email || "").trim().toLowerCase()
      const code = String(body.code || "").trim()
      if (!email || !code) return corsJson(400, { ok: false, error: "Email and code required" })
      const ok = await consumeOtp(sql, email, code, "sign_in")
      if (!ok) return corsJson(401, { ok: false, error: "Invalid or expired code" })
      let user = await findUserByEmail(sql, email)
      if (!user) {
        if (inviteOnlyEnabled(env) && !isPlatformAdmin(email, env)) {
          return corsJson(403, { ok: false, error: "No account for this email" })
        }
        user = await createUser(sql, { email, name: email.split("@")[0] || "User", password: "" })
      }
      return corsJson(200, await sessionPayload(env, sql, user))
    }

    if (action === "reset-password") {
      const email = String(body.email || "").trim().toLowerCase()
      const code = String(body.code || "").trim()
      const password = String(body.password || "")
      if (!email || !code) return corsJson(400, { ok: false, error: "Email and code required" })
      if (!password || password.length < 8) {
        return corsJson(400, { ok: false, error: "Password must be 8+ characters" })
      }
      const ok = await consumeOtp(sql, email, code, "reset_password")
      if (!ok) return corsJson(401, { ok: false, error: "Invalid or expired code" })
      const user = await findUserByEmail(sql, email)
      if (!user) return corsJson(404, { ok: false, error: "No account for this email" })
      await setUserPassword(sql, user.id, password)
      return corsJson(200, {
        ok: true,
        message: "Password updated. You can sign in now.",
        ...(await sessionPayload(env, sql, user)),
      })
    }

    if (action === "change-password") {
      const user = await requireUser(context.request, env)
      const currentPassword = String(body.currentPassword || body.current_password || "")
      const password = String(body.password || body.newPassword || "")
      if (!password || password.length < 8) {
        return corsJson(400, { ok: false, error: "New password must be 8+ characters" })
      }
      const row = await findUserByEmail(sql, user.email)
      if (!row) return corsJson(404, { ok: false, error: "Account not found" })
      if (row.password_hash) {
        if (!currentPassword || !(await verifyPassword(currentPassword, row.password_hash))) {
          return corsJson(401, { ok: false, error: "Current password is incorrect" })
        }
      }
      await setUserPassword(sql, row.id, password)
      return corsJson(200, { ok: true, message: "Password changed" })
    }

    if (action === "invite-user") {
      const admin = await requireAdmin(context.request, env)
      const email = String(body.email || "").trim().toLowerCase()
      const name = String(body.name || "").trim() || email.split("@")[0] || "User"
      const workspaceSlug = String(body.workspaceSlug || "").trim()
      let password = String(body.password || "")
      if (!email) return corsJson(400, { ok: false, error: "Email required" })
      if (password && password.length < 8) {
        return corsJson(400, { ok: false, error: "Password must be 8+ characters" })
      }
      if (!password) password = generateInvitePassword()

      let user = await findUserByEmail(sql, email)
      let created = false
      if (!user) {
        user = await createUser(sql, { email, name, password })
        created = true
      } else {
        await setUserPassword(sql, user.id, password)
        if (name && name !== user.name) {
          await sql`update app_users set name = ${name} where id = ${user.id}`
          user = { ...user, name }
        }
      }

      let workspace = null
      if (workspaceSlug) {
        const org = await assertOrgAccess(sql, admin, workspaceSlug, env)
        await sql`
          insert into organization_members (organization_id, user_id, role)
          values (${org.id}, ${user.id}, ${String(body.role || "member")})
          on conflict (organization_id, user_id) do update set role = excluded.role
        `
        workspace = { id: org.id, name: org.name, slug: org.slug, role: String(body.role || "member") }
      } else {
        workspace = await ensureUserWorkspace(sql, user, name)
      }

      let mailed = false
      let mailError = ""
      const loginUrl = resolveLoginUrl(context.request, body)
      const inviteBody = [
        `Hi ${name},`,
        "",
        "You have been invited to Zebriyo.",
        workspace?.name ? `Workspace: ${workspace.name}` : null,
        `Login: ${loginUrl}`,
        `Email: ${email}`,
        `Temporary password: ${password}`,
        "",
        "Sign in with the email and temporary password above.",
        "If this lands in spam, mark it as not spam so future invites arrive.",
        `Invited by: ${admin.email}`,
      ]
        .filter(Boolean)
        .join("\n")
      try {
        // BCC admin + contact inbox — SES Mail Manager can accept SMTP while
        // recipient delivery still fails (traffic policy / spam / missing Send-to-internet).
        await sendCrmEmail({
          to: email,
          bcc: [admin.email],
          replyTo: admin.email,
          subject: "Your Zebriyo workspace login",
          text: inviteBody,
          fromName: "Zebriyo",
        })
        mailed = true
      } catch (err) {
        mailError = err instanceof Error ? err.message : String(err)
        console.warn("invite mail failed", err)
      }

      if (mailed && admin.email && admin.email.toLowerCase() !== email) {
        try {
          await sendCrmEmail({
            to: admin.email,
            subject: `Invite credentials for ${email}`,
            text: [
              `You invited ${name} <${email}>.`,
              workspace?.name ? `Workspace: ${workspace.name}` : null,
              "",
              "Share these if their inbox never gets the invite:",
              `Login: ${loginUrl}`,
              `Email: ${email}`,
              `Temporary password: ${password}`,
            ]
              .filter(Boolean)
              .join("\n"),
            fromName: "Zebriyo",
          })
        } catch (err) {
          console.warn("admin invite copy failed", err)
        }
      }

      return corsJson(200, {
        ok: true,
        created,
        mailed,
        mailError: mailed ? undefined : mailError || undefined,
        user: publicUser(user, env),
        workspace,
        // Always returned — on-screen credentials are the source of truth
        credentials: { email, password, loginUrl },
        message: mailed
          ? "Credentials ready. Email was handed to SES — delivery is not guaranteed; copy the password below (a copy was also sent to your admin inbox)."
          : "User ready — mail failed; copy credentials below",
      })
    }

    if (action === "update-member") {
      const admin = await requireAdmin(context.request, env)
      const workspaceSlug = String(body.workspaceSlug || "").trim()
      const userId = String(body.userId || "").trim()
      if (!workspaceSlug || !userId) {
        return corsJson(400, { ok: false, error: "workspaceSlug and userId required" })
      }
      const org = await assertOrgAccess(sql, admin, workspaceSlug, env)
      const member = await updateOrgMember(sql, org.id, userId, {
        name: body.name,
        role: body.role != null ? normalizeMemberRole(body.role) : undefined,
      })
      return corsJson(200, {
        ok: true,
        member: {
          ...member,
          isAdmin: isPlatformAdmin(member.email, env),
        },
        message: "Member updated",
      })
    }

    if (action === "remove-member") {
      const admin = await requireAdmin(context.request, env)
      const workspaceSlug = String(body.workspaceSlug || "").trim()
      const userId = String(body.userId || "").trim()
      if (!workspaceSlug || !userId) {
        return corsJson(400, { ok: false, error: "workspaceSlug and userId required" })
      }
      if (userId === admin.id) {
        return corsJson(400, { ok: false, error: "You cannot remove yourself from the workspace" })
      }
      const org = await assertOrgAccess(sql, admin, workspaceSlug, env)
      await removeOrgMember(sql, org.id, userId)
      return corsJson(200, { ok: true, message: "Member removed from workspace" })
    }

    if (action === "my-role") {
      const user = await requireUser(context.request, env)
      const workspaces = await listWorkspacesForUser(sql, user, env)
      return corsJson(200, {
        ok: true,
        user: publicUser(user, env),
        isAdmin: isPlatformAdmin(user.email, env),
        workspaces,
      })
    }

    return corsJson(400, { ok: false, error: `Unknown action: ${action}` })
  } catch (error) {
    console.error("crm auth failed", error)
    return jsonError(error)
  }
}
