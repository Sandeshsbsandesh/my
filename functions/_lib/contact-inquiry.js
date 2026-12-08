import { MAIL, mailError } from "./mail-config.js"
import { sqlClient } from "./crm-db.js"
import { ensureTenant } from "./crm-service.js"

export { MAIL, mailError }

const MAX = {
  name: 120,
  email: 200,
  phone: 40,
  interest: 40,
  message: 2000,
}

const INTERESTS = new Set([
  "website",
  "ai-sales-agent",
  "custom-software",
  "digital-marketing",
  "both",
  "creators",
  "general",
])

const INTEREST_LABELS = {
  website: "Website / preview",
  "ai-sales-agent": "AI Sales Agent",
  "custom-software": "Custom Software",
  "digital-marketing": "Digital Marketing",
  both: "Website + AI Sales Agent",
  creators: "Creators / marketing workspace",
  general: "General enquiry",
}

function clip(value, max) {
  return String(value ?? "")
    .trim()
    .slice(0, max)
}

export function parseContactInquiry(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null
  if (clip(body.company, 200) || clip(body.website, 200)) return { honeypot: true }

  const name = clip(body.name, MAX.name)
  const email = clip(body.email, MAX.email).toLowerCase()
  const phone = clip(body.phone || body.whatsapp, MAX.phone)
  const message = clip(body.message, MAX.message)
  let interest = clip(body.interest, MAX.interest).toLowerCase() || "general"
  if (!INTERESTS.has(interest)) interest = "general"

  if (name.length < 2) return null
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null
  if (message.length < 5) return null

  return {
    honeypot: false,
    name,
    email,
    phone,
    interest,
    message,
    source: clip(body.source, 60) || "website_contact",
  }
}

export function contactMailSubject(inquiry) {
  const label = INTEREST_LABELS[inquiry.interest] || inquiry.interest
  return `Contact — ${label} — ${inquiry.name}`
}

export function formatContactMail(inquiry) {
  const sent = new Date().toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  })
  return [
    "New contact enquiry — Zebriyo",
    `Received: ${sent} IST`,
    "",
    `Name: ${inquiry.name}`,
    `Email: ${inquiry.email}`,
    `Phone / WhatsApp: ${inquiry.phone || "—"}`,
    `Interest: ${INTEREST_LABELS[inquiry.interest] || inquiry.interest}`,
    `Source: ${inquiry.source}`,
    "",
    "Message:",
    inquiry.message,
  ].join("\n")
}

export async function saveContactInquiry(env = {}, inquiry) {
  const sql = sqlClient(env)
  let orgId = null
  try {
    const { org } = await ensureTenant(sql, "goodkarma")
    orgId = org.id
  } catch {
    /* optional org link */
  }

  const rows = await sql`
    insert into contact_inquiries (
      organization_id, name, email, phone, interest, message, source, status, mail_sent
    ) values (
      ${orgId},
      ${inquiry.name},
      ${inquiry.email},
      ${inquiry.phone || null},
      ${inquiry.interest},
      ${inquiry.message},
      ${inquiry.source},
      'new',
      false
    )
    returning id, created_at
  `
  return rows[0]
}

export async function markContactMailSent(env = {}, id) {
  if (!id) return
  const sql = sqlClient(env)
  await sql`
    update contact_inquiries
    set mail_sent = true, status = 'emailed', updated_at = now()
    where id = ${id}
  `
}

export async function submitContactInquiry(env = {}, payload, sendMailFn) {
  const inquiry = parseContactInquiry(payload)
  if (!inquiry) {
    const err = new Error("Check your details and try again.")
    err.status = 400
    throw err
  }
  if (inquiry.honeypot) return { ok: true, honeypot: true }

  let saved = null
  try {
    saved = await saveContactInquiry(env, inquiry)
  } catch (error) {
    console.error("contact inquiry db failed", error)
    const err = new Error("Could not save your message. Try again.")
    err.status = 502
    throw err
  }

  try {
    await sendMailFn({
      subject: contactMailSubject(inquiry),
      text: formatContactMail(inquiry),
      replyTo: inquiry.email,
    })
    await markContactMailSent(env, saved.id).catch((e) => console.error("mark mail sent failed", e))
  } catch (error) {
    console.error("contact inquiry mail failed", error)
    const err = new Error(mailError(error))
    err.status = 502
    throw err
  }

  return { ok: true, id: saved.id }
}
