import { MAIL } from "./mail-config.js"
import { sendSmtp } from "./smtp-cloudflare.js"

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
 * Always uses Cloudflare sockets SMTP — same path as /api/preview (nodemailer crashes under nodejs_compat).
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

  await sendSmtp({
    to: recipient,
    bcc: bccList,
    subject,
    text,
    fromName: fromName || MAIL.fromName,
    replyTo,
  })

  return {
    provider: "ses-smtp",
    messageId: null,
    accepted: [recipient, ...bccList],
  }
}
