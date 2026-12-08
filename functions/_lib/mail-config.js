// TO is the inbox. FROM must be a verified sender identity for this SMTP account.
export const MAIL = {
  host: "qkf4u3n8bmsa.jd2m.mail-manager-smtp.amazonaws.com",
  port: 587,
  user: "inp-gvhapnrfc6ouq4p7aupebeiy",
  pass: "Resolve@321",
  to: "sandesh@resolveindia.com",
  fromName: "Zebriyo",
  fromEmail: "hello@zebriyo.com",
}

const MAX = {
  name: 120,
  email: 200,
  whatsapp: 30,
  projectName: 120,
  goal: 1200,
  links: 500,
  notes: 800,
  timing: 80,
  type: 40,
  replyVia: 20,
}

function clip(value, max) {
  return String(value ?? "")
    .trim()
    .slice(0, max)
}

export function parseDraft(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null
  if (clip(body.website, 200)) return { honeypot: true }
  const email = clip(body.email, MAX.email).toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null
  const name = clip(body.name, MAX.name)
  const projectName = clip(body.projectName, MAX.projectName)
  const goal = clip(body.goal, MAX.goal)
  if (name.length < 2 || projectName.length < 2 || goal.length < 10) return null
  return {
    honeypot: false,
    type: clip(body.type, MAX.type),
    projectName,
    goal,
    pages: Array.isArray(body.pages) ? body.pages.map((item) => clip(item, 40)).filter(Boolean).slice(0, 12) : [],
    integrations: Array.isArray(body.integrations)
      ? body.integrations.map((item) => clip(item, 40)).filter(Boolean).slice(0, 12)
      : [],
    links: clip(body.links, MAX.links),
    timing: clip(body.timing, MAX.timing),
    notes: clip(body.notes, MAX.notes),
    name,
    email,
    whatsapp: clip(body.whatsapp, MAX.whatsapp),
    replyVia: clip(body.replyVia, MAX.replyVia) === "whatsapp" ? "whatsapp" : "email",
  }
}

export function formatMail(draft) {
  const sent = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })
  return [
    "New website preview request — Zebriyo",
    `Received: ${sent} IST`,
    "",
    `Name: ${draft.name}`,
    `Email: ${draft.email}`,
    `WhatsApp: ${draft.whatsapp || "—"}`,
    `Reply via: ${draft.replyVia === "whatsapp" ? "WhatsApp" : "Email"}`,
    "",
    `Project type: ${draft.type || "—"}`,
    `Project name: ${draft.projectName}`,
    "",
    "What the site should do:",
    draft.goal,
    "",
    `Pages: ${draft.pages.join(", ") || "—"}`,
    `Integrations: ${draft.integrations.join(", ") || "—"}`,
    `Timing: ${draft.timing || "—"}`,
    "",
    "Links:",
    draft.links || "—",
    "",
    "Notes:",
    draft.notes || "—",
  ].join("\n")
}

export function mailSubject(draft) {
  return `Website preview — ${draft.projectName}`
}

export function mailError(error) {
  const text = String(error?.message || error || "")
  if (text.includes("not verified") || text.includes("Email address is not verified")) {
    return `SMTP has not verified the From address (${MAIL.fromEmail}). The To inbox does not need verification.`
  }
  return "Could not send right now. Try again."
}
