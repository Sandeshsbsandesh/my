import { MAIL, mailError } from "./mail-config.js"
import { sqlClient } from "./crm-db.js"
import { ensureTenant } from "./crm-service.js"

export { MAIL, mailError }

const MAX = {
  name: 120,
  email: 200,
  phone: 40,
  company: 160,
  softwareType: 120,
  fieldRelated: 160,
  integrations: 800,
  requirements: 3000,
}

function clip(value, max) {
  return String(value ?? "")
    .trim()
    .slice(0, max)
}

export function parseSoftwareQuote(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null
  if (clip(body.website, 200) || clip(body.fax, 200)) return { honeypot: true }

  const name = clip(body.name, MAX.name)
  const email = clip(body.email, MAX.email).toLowerCase()
  const phone = clip(body.phone || body.whatsapp, MAX.phone)
  const company = clip(body.company, MAX.company)
  const softwareType = clip(body.softwareType || body.software_type || body.type, MAX.softwareType)
  const fieldRelated = clip(body.fieldRelated || body.field_related || body.field, MAX.fieldRelated)
  const integrations = clip(body.integrations || body.integration, MAX.integrations)
  const requirements = clip(body.requirements || body.message, MAX.requirements)

  if (name.length < 2) return null
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null
  if (softwareType.length < 2) return null
  if (requirements.length < 10) return null

  return {
    honeypot: false,
    name,
    email,
    phone,
    company,
    softwareType,
    fieldRelated,
    integrations,
    requirements,
    source: clip(body.source, 60) || "custom_software_page",
  }
}

export function softwareQuoteSubject(quote) {
  return `Software quote — ${quote.softwareType} — ${quote.name}`
}

export function formatSoftwareQuoteMail(quote) {
  const sent = new Date().toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  })
  return [
    "New custom software quote — Zebriyo",
    `Received: ${sent} IST`,
    "",
    `Name: ${quote.name}`,
    `Email: ${quote.email}`,
    `Phone / WhatsApp: ${quote.phone || "—"}`,
    `Company: ${quote.company || "—"}`,
    "",
    `Type of software: ${quote.softwareType}`,
    `Field / industry: ${quote.fieldRelated || "—"}`,
    "",
    "Integrations required:",
    quote.integrations || "—",
    "",
    "Requirements:",
    quote.requirements,
  ].join("\n")
}

export async function saveSoftwareQuote(env = {}, quote) {
  const sql = sqlClient(env)
  let orgId = null
  try {
    const { org } = await ensureTenant(sql, "goodkarma")
    orgId = org.id
  } catch {
    /* optional */
  }

  const rows = await sql`
    insert into software_quotes (
      organization_id, name, email, phone, company,
      software_type, field_related, integrations, requirements,
      source, status, mail_sent
    ) values (
      ${orgId},
      ${quote.name},
      ${quote.email},
      ${quote.phone || null},
      ${quote.company || null},
      ${quote.softwareType},
      ${quote.fieldRelated},
      ${quote.integrations},
      ${quote.requirements},
      ${quote.source},
      'new',
      false
    )
    returning id, created_at
  `
  return rows[0]
}

export async function markSoftwareQuoteMailed(env = {}, id) {
  if (!id) return
  const sql = sqlClient(env)
  await sql`
    update software_quotes
    set mail_sent = true, status = 'emailed', updated_at = now()
    where id = ${id}
  `
}

export async function submitSoftwareQuote(env = {}, payload, sendMailFn) {
  const quote = parseSoftwareQuote(payload)
  if (!quote) {
    const err = new Error("Check your details and try again.")
    err.status = 400
    throw err
  }
  if (quote.honeypot) return { ok: true, honeypot: true }

  let saved = null
  try {
    saved = await saveSoftwareQuote(env, quote)
  } catch (error) {
    console.error("software quote db failed", error)
    const err = new Error("Could not save your quote request. Try again.")
    err.status = 502
    throw err
  }

  try {
    await sendMailFn({
      subject: softwareQuoteSubject(quote),
      text: formatSoftwareQuoteMail(quote),
      replyTo: quote.email,
    })
    await markSoftwareQuoteMailed(env, saved.id).catch((e) => console.error("mark quote mailed failed", e))
  } catch (error) {
    console.error("software quote mail failed", error)
    const err = new Error(mailError(error))
    err.status = 502
    throw err
  }

  return { ok: true, id: saved.id }
}
