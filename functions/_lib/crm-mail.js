import { MAIL } from "./mail-config.js"

function isCloudflareRuntime() {
  try {
    if (globalThis.navigator?.userAgent === "Cloudflare-Workers") return true
  } catch {
    /* ignore */
  }
  if (typeof HTMLRewriter !== "undefined") return true
  if (typeof WebSocketPair !== "undefined") return true
  // Set on Cloudflare Pages (build + Functions).
  if (typeof process !== "undefined" && (process.env?.CF_PAGES === "1" || process.env?.CF_PAGES_COMMIT_SHA)) {
    return true
  }
  return false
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
 * Cloudflare Pages: always use sockets SMTP (same as /api/preview).
 * Literal dynamic import so the module is bundled; never nodemailer on CF.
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

  const from = fromName || MAIL.fromName

  // Prefer Cloudflare SMTP unless we are clearly on local Node (vite plugin / scripts).
  if (isCloudflareRuntime() || !(typeof process !== "undefined" && process.versions?.node)) {
    // @vite-ignore + runtime path: keep Vite config away from cloudflare:sockets.
    const smtpMod = "./smtp-" + "cloudflare.js"
    const { sendSmtp } = await import(/* @vite-ignore */ smtpMod)
    await sendSmtp({
      to: recipient,
      bcc: bccList,
      subject,
      text,
      fromName: from,
      replyTo,
    })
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
    from: `${from} <${MAIL.fromEmail}>`,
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
