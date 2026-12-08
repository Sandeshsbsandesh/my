import nodemailer from "nodemailer"
import { MAIL } from "../functions/_lib/mail-config.js"

const to = process.argv[2] || MAIL.to
const transporter = nodemailer.createTransport({
  host: MAIL.host,
  port: MAIL.port,
  secure: false,
  requireTLS: true,
  auth: { user: MAIL.user, pass: MAIL.pass },
  logger: true,
  debug: true,
})

const info = await transporter.sendMail({
  from: `${MAIL.fromName} <${MAIL.fromEmail}>`,
  to,
  bcc: MAIL.to && MAIL.to !== to ? MAIL.to : undefined,
  subject: `Zebriyo delivery probe ${Date.now()}`,
  text: [
    "If you see this, SES Mail Manager delivered to this inbox.",
    `To: ${to}`,
    `From: ${MAIL.fromEmail}`,
    `At: ${new Date().toISOString()}`,
  ].join("\n"),
})

console.log(
  JSON.stringify(
    {
      to,
      accepted: info.accepted,
      rejected: info.rejected,
      pending: info.pending,
      response: info.response,
      messageId: info.messageId,
    },
    null,
    2,
  ),
)
