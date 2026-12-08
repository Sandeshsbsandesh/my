import { MAIL } from "./mail-config.js"

function isNodeRuntime() {
  return typeof process !== "undefined" && Boolean(process.versions?.node)
}

/** Send CRM follow-up to the lead contact (SES SMTP). */
export async function sendCrmEmail({ to, subject, text, fromName }) {
  const recipient = String(to || "").trim()
  if (!recipient || !recipient.includes("@")) throw new Error("Lead has no valid email")

  if (isNodeRuntime()) {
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
      subject,
      text,
    })
    return { provider: "ses-smtp", messageId: info.messageId || null }
  }

  // Keep path dynamic so Vite/Node config load never resolves cloudflare:sockets.
  const smtpPath = "./smtp-cloudflare.js"
  const { sendSmtp } = await import(/* @vite-ignore */ smtpPath)
  await sendSmtp({ to: recipient, subject, text, fromName: fromName || MAIL.fromName })
  return { provider: "ses-smtp", messageId: null }
}
