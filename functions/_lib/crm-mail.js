import { MAIL } from "./mail-config.js"

function isCloudflareRuntime() {
  try {
    if (globalThis.navigator?.userAgent === "Cloudflare-Workers") return true
  } catch {
    /* ignore */
  }
  // Cloudflare-only global — true under Pages Functions even with nodejs_compat.
  return typeof HTMLRewriter !== "undefined"
}

function uniqueEmails(list) {
  const seen = new Set()
  const out = []
  for (const raw of list) {
    const email = String(raw || "")
      .trim()
      .toLowerCase()
    if (!email || !email.includes("@") || seen.has(email)) continue
    seen.add(email)
    out.push(email)
  }
  return out
}

/**
 * Send CRM / auth mail through SES Mail Manager SMTP.
 * On Cloudflare: sockets SMTP (dynamic import so Vite never resolves cloudflare:).
 * On real Node only: nodemailer.
 */
export async function sendCrmEmail({
  to,
  subject,
  text,
  fromName,
  bcc,
  replyTo,
  /** When false, do not BCC the shared inbox (use for OTPs). */
  copyInbox = true,
}) {
  const recipient = String(to || "").trim()
  if (!recipient || !recipient.includes("@")) throw new Error("Lead has no valid email")
  const bccList = uniqueEmails(
    [...(Array.isArray(bcc) ? bcc : [bcc]), ...(copyInbox ? [MAIL.to] : [])].filter(Boolean),
  ).filter((email) => email !== recipient.toLowerCase())

  const payload = {
    to: recipient,
    bcc: bccList,
    subject,
    text,
    fromName: fromName || MAIL.fromName,
    replyTo,
  }

  if (isCloudflareRuntime() || !(typeof process !== "undefined" && process.versions?.node)) {
    // Dynamic path keeps Vite's Node ESM loader away from cloudflare:sockets.
    const smtpPath = "./smtp-cloudflare.js"
    const { sendSmtp } = await import(/* @vite-ignore */ smtpPath)
    await sendSmtp(payload)
    return { provider: "ses-smtp", messageId: null, accepted: [recipient, ...bccList] }
  }

  const nodemailer = (await import("nodemailer")).default
  const transporter = nodemailer.createTransport({
    host: MAIL.host,
    port: MAIL.port,
    secure: false,
    requireTLS: true,
    auth: { user: MAIL.user, pass: MAIL.pass },
  })
  const info = await transporter.sendMail({
    from: `${payload.fromName} <${MAIL.fromEmail}>`,
    to: recipient,
    bcc: bccList.length ? bccList : undefined,
    replyTo: replyTo || undefined,
    subject,
    text,
  })
  if (info.rejected?.length) {
    throw new Error(`Mail rejected for: ${info.rejected.join(", ")}`)
  }
  return {
    provider: "ses-smtp",
    messageId: info.messageId || null,
    accepted: info.accepted || [recipient],
    response: info.response || null,
  }
}
