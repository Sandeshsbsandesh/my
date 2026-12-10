import { corsJson, sqlClient } from "../../_lib/crm-db.js"
import {
  createUser,
  findUserByEmail,
  inviteOnlyEnabled,
  isPlatformAdmin,
  issueOtp,
} from "../../_lib/crm-auth.js"
import { sendSmtp } from "../../_lib/smtp-cloudflare.js"

const PURPOSES = new Set(["sign_in", "reset_password"])

/**
 * Dedicated OTP endpoint — static SMTP import (same as /api/preview).
 * Body: { email, name?, purpose?: "sign_in" | "reset_password" }
 */
export async function onRequest(context) {
  if (context.request.method === "OPTIONS") return corsJson(204, {})
  if (context.request.method !== "POST") {
    return corsJson(405, { ok: false, error: "Use POST" })
  }

  const env = context.env || {}

  try {
    const body = await context.request.json().catch(() => ({}))
    const email = String(body.email || "").trim().toLowerCase()
    const purposeRaw = String(body.purpose || "sign_in").trim()
    const purpose = PURPOSES.has(purposeRaw) ? purposeRaw : "sign_in"
    if (!email) return corsJson(400, { ok: false, error: "Email required" })

    const sql = sqlClient(env)
    let user = await findUserByEmail(sql, email)

    if (purpose === "reset_password") {
      if (!user) {
        return corsJson(404, { ok: false, error: "No account for this email" })
      }
    } else if (!user) {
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

    const code = await issueOtp(sql, email, purpose)
    const allowDevCode =
      String(env.AUTH_DEV_RETURN_OTP || process.env.AUTH_DEV_RETURN_OTP || "").trim() === "1"

    const subject =
      purpose === "reset_password" ? "Your Zebriyo password reset code" : "Your Zebriyo sign-in code"
    const text =
      purpose === "reset_password"
        ? `Your password reset code is ${code}. It expires in 10 minutes.`
        : `Your sign-in code is ${code}. It expires in 10 minutes.`

    try {
      await sendSmtp({
        to: email,
        subject,
        text,
        fromName: "Zebriyo",
      })
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err || "mail failed")
      console.warn("otp mail failed", detail)
      if (allowDevCode) {
        return corsJson(200, {
          ok: true,
          mailed: false,
          purpose,
          devCode: code,
          message: `Code generated (mail failed: ${detail})`,
        })
      }
      return corsJson(502, {
        ok: false,
        error: `Could not send email: ${detail}`,
      })
    }

    return corsJson(200, {
      ok: true,
      mailed: true,
      purpose,
      message: "Code sent",
    })
  } catch (error) {
    console.error("send-otp failed", error)
    return corsJson(500, {
      ok: false,
      error: error instanceof Error ? error.message : "Could not send code",
    })
  }
}
