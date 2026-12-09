import { MAIL } from "./mail-config.js"

function isCloudflareWorker() {
  try {
    return globalThis.navigator?.userAgent === "Cloudflare-Workers"
  } catch {
    return false
  }
}

/** Real Node only — nodejs_compat on Workers also sets process.versions.node. */
function useNodemailer() {
  if (isCloudflareWorker()) return false
  return typeof process !== "undefined" && Boolean(process.versions?.node)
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

/** Send CRM / auth mail through SES Mail Manager SMTP. */
export async function sendCrmEmail({ to, subject, text, fromName, bcc, replyTo }) {
  const recipient = String(to || "").trim()
  if (!recipient || !recipient.includes("@")) throw new Error("Lead has no valid email")
  const bccList = uniqueEmails([...(Array.isArray(bcc) ? bcc : [bcc]), MAIL.to].filter(Boolean)).filter(
    (email) => email !== recipient.toLowerCase(),
  )

  if (useNodemailer()) {
    const nodemailer = (await import("nodemailer")).default
    const transporter = nodemailer.createTransport({
      host: MAIL.host,
      port: MAIL.port,
      secure: false,
      requireTLS: true,
      auth: { user: MAIL.user, pass: MAIL.pass },
    })
    const info = await transporter.sendMail({
      from: `${fromName || MAIL.fromName} <${MAIL.fromEmail}>`,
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

  // Keep path dynamic so Vite/Node config load never resolves cloudflare:sockets.
  const smtpPath = "./smtp-cloudflare.js"
  const { sendSmtp } = await import(/* @vite-ignore */ smtpPath)
  await sendSmtp({
    to: recipient,
    bcc: bccList,
    subject,
    text,
    fromName: fromName || MAIL.fromName,
    replyTo,
  })
  return { provider: "ses-smtp", messageId: null, accepted: [recipient, ...bccList] }
}
