import fs from "fs"
import path from "path"
import { fileURLToPath } from "url"
import nodemailer from "nodemailer"
import {
  bulkCreateLeads,
  createLead,
  deleteLead,
  getLead,
  getOverview,
  listActivities,
  listJobs,
  listLeads,
  updateLead,
  runCron,
} from "../functions/_lib/crm-service.js"
import {
  createStream,
  deleteStream,
  listStreams,
  updateStream,
} from "../functions/_lib/crm-streams.js"
import {
  createNote,
  deleteNote,
  getNotepad,
  saveScratch,
  updateNote,
  updateNotepadSettings,
} from "../functions/_lib/crm-notes.js"
import { MAIL } from "../functions/_lib/mail-config.js"
import { listOccasions } from "../functions/_lib/crm-occasions.js"
import {
  connectIntegration,
  disconnectIntegration,
  enqueueWebhook,
  getIntegrationConnectSchema,
  listAuditLogs,
  listIntegrations,
  verifyWebhookSignature,
} from "../functions/_lib/crm-integrations.js"
import {
  canSendWhatsapp,
  createSocialPost,
  getGoogleInsights,
  listFormEndpoints,
  listInbox,
  listSocialPosts,
  listWhatsappTemplates,
  processChannelWebhook,
  queueWhatsappOutbound,
  reviewSocialPost,
  submitPublicForm,
  upsertWhatsappTemplate,
} from "../functions/_lib/crm-channels.js"
import { sqlClient } from "../functions/_lib/crm-db.js"
import {
  authErrorStatus,
  createUser,
  createWorkspaceForUser,
  findUserByEmail,
  inviteOnlyEnabled,
  isPlatformAdmin,
  issueOtp,
  listWorkspacesForUser,
  requireOrgAccess,
  requireUser,
} from "../functions/_lib/crm-auth.js"
// Note: do not import functions/api/crm/send-otp.js here — it pulls cloudflare:sockets.
import { onRequest as authOnRequest } from "../functions/api/crm/auth.js"
import { onRequest as influencersOnRequest } from "../functions/api/crm/influencers.js"
import { onRequest as contentOnRequest } from "../functions/api/crm/content.js"
import { onRequest as publisherOnRequest } from "../functions/api/crm/publisher.js"
import { onRequest as boostPrOnRequest } from "../functions/api/crm/boost-pr.js"
import { onRequest as campaignsOnRequest } from "../functions/api/crm/campaigns.js"
import { onRequest as designPrintOnRequest } from "../functions/api/crm/design-print.js"
import { onRequest as creatorsOnRequest } from "../functions/api/crm/creators.js"
import { onRequest as workspaceProfileOnRequest } from "../functions/api/crm/workspace-profile.js"
import { onRequest as briefingOnRequest } from "../functions/api/crm/briefing.js"
import { onRequest as askOnRequest } from "../functions/api/crm/ask.js"
import { onRequest as plansOnRequest } from "../functions/api/crm/plans.js"
import { onRequest as sequencesOnRequest } from "../functions/api/crm/sequences.js"
import { onRequest as oauthGoogleOnRequest } from "../functions/api/crm/oauth-google.js"
import { onRequest as googleOauthCallbackOnRequest } from "../functions/api/crm/google-oauth-callback.js"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return {}
  const out = {}
  for (const line of fs.readFileSync(filePath, "utf8").split(/\r?\n/)) {
    if (!line || line.startsWith("#")) continue
    const i = line.indexOf("=")
    if (i <= 0) continue
    let value = line.slice(i + 1)
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    out[line.slice(0, i)] = value
  }
  return out
}

function localEnv() {
  return {
    ...loadEnvFile(path.join(root, ".env")),
    ...loadEnvFile(path.join(root, ".env.local")),
    ...process.env,
  }
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    req.on("data", (chunk) => {
      size += chunk.length
      if (size > 2_000_000) {
        reject(new Error("too large"))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")))
    req.on("error", reject)
  })
}

function send(res, status, body) {
  res.statusCode = status
  res.setHeader("content-type", "application/json; charset=utf-8")
  res.setHeader("cache-control", "no-store")
  res.end(JSON.stringify(body))
}

function headersFromNode(req) {
  return {
    get(name) {
      const key = String(name).toLowerCase()
      const raw = req.headers[key]
      return Array.isArray(raw) ? raw[0] : raw || null
    },
  }
}

export function crmApiPlugin() {
  return {
    name: "crm-api",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        // Use Host so OAuth redirect_uri is http://localhost:5173/... (not http://localhost/...).
        const host = String(req.headers.host || "localhost:5173").split(",")[0].trim()
        const proto = String(req.headers["x-forwarded-proto"] || "http").split(",")[0].trim()
        const url = new URL(req.url || "/", `${proto}://${host}`)
        const pathname = url.pathname.replace(/\/$/, "") || "/"
        if (!pathname.startsWith("/api/crm")) return next()

        const env = localEnv()
        const slug = url.searchParams.get("org") || "goodkarma"
        const requestLike = {
          method: req.method,
          headers: headersFromNode(req),
          json: async () => JSON.parse((await readBody(req)) || "{}"),
          url: url.toString(),
        }

        try {
          if (pathname === "/api/crm/send-otp" && req.method === "POST") {
            const body = JSON.parse((await readBody(req)) || "{}")
            const email = String(body.email || "").trim().toLowerCase()
            if (!email) {
              res.statusCode = 400
              res.setHeader("content-type", "application/json; charset=utf-8")
              return res.end(JSON.stringify({ ok: false, error: "Email required" }))
            }
            const sql = sqlClient(env)
            const purposeRaw = String(body.purpose || "sign_in").trim()
            const purpose = purposeRaw === "reset_password" ? "reset_password" : "sign_in"
            let user = await findUserByEmail(sql, email)
            if (purpose === "reset_password") {
              if (!user) {
                res.statusCode = 404
                res.setHeader("content-type", "application/json; charset=utf-8")
                return res.end(JSON.stringify({ ok: false, error: "No account for this email" }))
              }
            } else if (!user) {
              if (inviteOnlyEnabled(env) && !isPlatformAdmin(email, env)) {
                res.statusCode = 403
                res.setHeader("content-type", "application/json; charset=utf-8")
                return res.end(
                  JSON.stringify({
                    ok: false,
                    error: "No account for this email. Ask the platform admin to invite you.",
                  }),
                )
              }
              user = await createUser(sql, {
                email,
                name: String(body.name || email.split("@")[0] || "User"),
                password: "",
              })
            }
            const code = await issueOtp(sql, email, purpose)
            try {
              const transporter = nodemailer.createTransport({
                host: env.SMTP_HOST || MAIL.host,
                port: Number(env.SMTP_PORT || MAIL.port || 587),
                secure: false,
                requireTLS: true,
                auth: {
                  user: env.SMTP_USER || MAIL.user,
                  pass: env.SMTP_PASS || MAIL.pass,
                },
              })
              const subject =
                purpose === "reset_password"
                  ? `Your Zebriyo password reset code: ${code}`
                  : `Your Zebriyo sign-in code: ${code}`
              const info = await transporter.sendMail({
                from: `${env.MAIL_FROM_NAME || MAIL.fromName} <${env.MAIL_FROM_EMAIL || MAIL.fromEmail}>`,
                to: email,
                subject,
                text: [
                  purpose === "reset_password"
                    ? `Your Zebriyo password reset code is ${code}.`
                    : `Your Zebriyo sign-in code is ${code}.`,
                  "",
                  "It expires in 10 minutes.",
                  "",
                  "If you did not request this, you can ignore this email.",
                ].join("\n"),
              })
              res.statusCode = 200
              res.setHeader("content-type", "application/json; charset=utf-8")
              return res.end(
                JSON.stringify({
                  ok: true,
                  mailed: true,
                  purpose,
                  message: "Code sent",
                  messageId: info.messageId || null,
                  accepted: info.accepted || [email],
                }),
              )
            } catch (mailErr) {
              const detail = mailErr instanceof Error ? mailErr.message : String(mailErr || "mail failed")
              console.warn("local send-otp mail failed", detail)
              res.statusCode = 502
              res.setHeader("content-type", "application/json; charset=utf-8")
              return res.end(
                JSON.stringify({
                  ok: false,
                  error: `Could not send email: ${detail}`,
                }),
              )
            }
          }

          if (
            pathname === "/api/crm/auth" ||
            pathname === "/api/crm/influencers" ||
            pathname === "/api/crm/content" ||
            pathname === "/api/crm/publisher" ||
            pathname === "/api/crm/boost-pr" ||
            pathname === "/api/crm/campaigns" ||
            pathname === "/api/crm/design-print" ||
            pathname === "/api/crm/creators" ||
            pathname === "/api/crm/workspace-profile" ||
            pathname === "/api/crm/briefing" ||
            pathname === "/api/crm/ask" ||
            pathname === "/api/crm/plans" ||
            pathname === "/api/crm/sequences" ||
            pathname === "/api/crm/oauth-google" ||
            pathname === "/api/crm/google-oauth-callback"
          ) {
            const handler =
              pathname === "/api/crm/auth"
                ? authOnRequest
                : pathname === "/api/crm/influencers"
                  ? influencersOnRequest
                  : pathname === "/api/crm/content"
                    ? contentOnRequest
                    : pathname === "/api/crm/publisher"
                      ? publisherOnRequest
                      : pathname === "/api/crm/boost-pr"
                        ? boostPrOnRequest
                        : pathname === "/api/crm/campaigns"
                          ? campaignsOnRequest
                          : pathname === "/api/crm/design-print"
                            ? designPrintOnRequest
                            : pathname === "/api/crm/workspace-profile"
                              ? workspaceProfileOnRequest
                              : pathname === "/api/crm/briefing"
                                ? briefingOnRequest
                                : pathname === "/api/crm/ask"
                                  ? askOnRequest
                                  : pathname === "/api/crm/plans"
                                    ? plansOnRequest
                                    : pathname === "/api/crm/sequences"
                                      ? sequencesOnRequest
                                      : pathname === "/api/crm/oauth-google"
                                        ? oauthGoogleOnRequest
                                        : pathname === "/api/crm/google-oauth-callback"
                                          ? googleOauthCallbackOnRequest
                                          : creatorsOnRequest
            const response = await handler({
              request: new Request(url.toString(), {
                method: req.method,
                headers: req.headers,
                body: ["GET", "HEAD"].includes(req.method || "GET")
                  ? undefined
                  : await readBody(req),
              }),
              env,
            })
            const text = await response.text()
            res.statusCode = response.status
            // Forward handler headers (OAuth callback needs Location + text/html, not forced JSON).
            const contentType = response.headers.get("content-type")
            res.setHeader(
              "content-type",
              contentType || "application/json; charset=utf-8",
            )
            const location = response.headers.get("location")
            if (location) res.setHeader("location", location)
            res.setHeader(
              "cache-control",
              response.headers.get("cache-control") || "no-store",
            )
            return res.end(text)
          }

          if (pathname === "/api/crm/workspaces") {
            const user = await requireUser(requestLike, env)
            const sql = sqlClient(env)
            if (req.method === "GET") {
              const workspaces = await listWorkspacesForUser(sql, user, env)
              return send(res, 200, {
                ok: true,
                workspaces: workspaces.map((w) => {
                  const branding =
                    w.branding_json && typeof w.branding_json === "object" ? w.branding_json : {}
                  return {
                    id: w.slug,
                    name: w.name,
                    slug: w.slug,
                    role: w.role,
                    timezone: w.timezone || "Asia/Kolkata",
                    logoUrl: typeof branding.logoUrl === "string" ? branding.logoUrl : "",
                    websiteUrl: typeof branding.website === "string" ? branding.website : "",
                    createdAt: w.created_at,
                  }
                }),
              })
            }
            if (req.method === "POST") {
              const payload = JSON.parse((await readBody(req)) || "{}")
              const workspace = await createWorkspaceForUser(sql, user, String(payload.name || ""))
              return send(res, 200, {
                ok: true,
                workspace: {
                  id: workspace.slug,
                  name: workspace.name,
                  slug: workspace.slug,
                  role: workspace.role,
                },
              })
            }
            return send(res, 405, { ok: false, error: "Use GET or POST" })
          }

          const isPublic =
            pathname.startsWith("/api/crm/webhooks/") ||
            pathname === "/api/crm/cron" ||
            (pathname === "/api/crm/forms" &&
              req.method === "POST" &&
              (url.searchParams.get("action") === "submit" || url.searchParams.get("key")))

          if (!isPublic) {
            await requireOrgAccess(requestLike, env, slug)
          }

          if (pathname === "/api/crm/overview" && req.method === "GET") {
            const data = await getOverview(env, slug)
            return send(res, 200, { ok: true, ...data })
          }

          if (pathname === "/api/crm/occasions" && req.method === "GET") {
            const year = url.searchParams.get("year") || String(new Date().getFullYear())
            const country = url.searchParams.get("country") || "IN"
            const region = url.searchParams.get("region") || "KA"
            const data = await listOccasions(year, country, region)
            return send(res, 200, { ok: true, ...data })
          }

          if (pathname === "/api/crm/integrations") {
            const provider = url.searchParams.get("provider") || ""
            const action = url.searchParams.get("action") || ""
            if (req.method === "GET") {
              if (action === "audit") {
                const data = await listAuditLogs(env, slug, url.searchParams.get("limit") || "50")
                return send(res, 200, { ok: true, ...data })
              }
              if (action === "schema") {
                if (!provider) return send(res, 400, { ok: false, error: "provider is required" })
                const schema = getIntegrationConnectSchema(provider, env)
                if (!schema) return send(res, 404, { ok: false, error: "No connect schema for provider" })
                return send(res, 200, { ok: true, schema })
              }
              const data = await listIntegrations(env, slug)
              return send(res, 200, { ok: true, ...data })
            }
            if (req.method === "POST") {
              if (!provider) return send(res, 400, { ok: false, error: "provider is required" })
              const payload = JSON.parse((await readBody(req)) || "{}")
              if (action === "disconnect") {
                const integration = await disconnectIntegration(env, provider, slug)
                return send(res, 200, { ok: true, integration })
              }
              try {
                const integration = await connectIntegration(env, provider, payload, slug)
                return send(res, 200, { ok: true, integration })
              } catch (connectError) {
                const message = connectError instanceof Error ? connectError.message : "Connect failed"
                return send(res, 400, { ok: false, error: message })
              }
            }
            return send(res, 405, { ok: false, error: "Use GET or POST" })
          }

          if (pathname === "/api/crm/whatsapp") {
            const action = url.searchParams.get("action") || ""
            if (req.method === "GET") {
              if (action === "inbox") {
                const data = await listInbox(env, slug, url.searchParams.get("limit") || "40")
                return send(res, 200, { ok: true, ...data })
              }
              if (action === "can-send") {
                const leadId = url.searchParams.get("leadId")
                if (!leadId) return send(res, 400, { ok: false, error: "leadId required" })
                const data = await canSendWhatsapp(env, leadId, slug)
                return send(res, 200, { ok: true, ...data })
              }
              const data = await listWhatsappTemplates(env, slug)
              return send(res, 200, { ok: true, ...data })
            }
            if (req.method === "POST") {
              const payload = JSON.parse((await readBody(req)) || "{}")
              if (action === "send") {
                const data = await queueWhatsappOutbound(env, payload, slug)
                return send(res, 200, { ok: true, ...data })
              }
              const template = await upsertWhatsappTemplate(env, payload, slug)
              return send(res, 200, { ok: true, template })
            }
            return send(res, 405, { ok: false, error: "Use GET or POST" })
          }

          if (pathname === "/api/crm/forms") {
            const action = url.searchParams.get("action") || ""
            const key = url.searchParams.get("key") || ""
            if (req.method === "GET") {
              const data = await listFormEndpoints(env, slug)
              return send(res, 200, { ok: true, ...data })
            }
            if (req.method === "POST" && (action === "submit" || key)) {
              const payload = JSON.parse((await readBody(req)) || "{}")
              const publicKey = key || payload.publicKey || payload.public_key
              if (!publicKey) return send(res, 400, { ok: false, error: "public key required" })
              const data = await submitPublicForm(env, publicKey, payload)
              return send(res, 201, data)
            }
            return send(res, 405, { ok: false, error: "Use GET or POST" })
          }

          if (pathname === "/api/crm/social") {
            const action = url.searchParams.get("action") || ""
            const postId = url.searchParams.get("id") || ""
            if (req.method === "GET") {
              const data = await listSocialPosts(env, slug, url.searchParams.get("limit") || "40")
              return send(res, 200, { ok: true, ...data })
            }
            if (req.method === "POST") {
              const payload = JSON.parse((await readBody(req)) || "{}")
              if (action === "approve" || action === "reject" || action === "publish") {
                if (!postId) return send(res, 400, { ok: false, error: "id required" })
                const post = await reviewSocialPost(env, postId, action, payload, slug)
                return send(res, 200, { ok: true, post })
              }
              const post = await createSocialPost(env, payload, slug)
              return send(res, 201, { ok: true, post })
            }
            return send(res, 405, { ok: false, error: "Use GET or POST" })
          }

          if (pathname === "/api/crm/google" && req.method === "GET") {
            const data = await getGoogleInsights(env, slug)
            return send(res, 200, { ok: true, ...data })
          }

          if (pathname.startsWith("/api/crm/webhooks/") && req.method === "POST") {
            const platform = pathname.replace("/api/crm/webhooks/", "").replace(/\/$/, "")
            const rawBody = (await readBody(req)) || ""
            let payload = {}
            try {
              payload = rawBody ? JSON.parse(rawBody) : {}
            } catch {
              payload = { raw: rawBody }
            }
            const signature =
              headersFromNode(req).get("x-hub-signature-256") ||
              headersFromNode(req).get("x-signature") ||
              headersFromNode(req).get("x-webhook-signature") ||
              ""
            const skipSig = url.searchParams.get("dev") === "1" || env.WEBHOOK_DEV_OPEN === "1"
            const check = skipSig ? { ok: true } : verifyWebhookSignature(env, platform, rawBody, signature)
            const event = await enqueueWebhook(env, platform, payload, {
              orgSlug: slug,
              eventType: payload.event || payload.type || null,
              externalEventId: payload.id || payload.leadgen_id || null,
              signatureValid: check.ok,
            })
            if (!check.ok) return send(res, 401, { ok: false, error: check.error, eventId: event.id })
            const result = await processChannelWebhook(env, platform, payload, slug)
            return send(res, 202, { ok: true, queued: true, eventId: event.id, result })
          }

          if (pathname === "/api/crm/leads") {
            const leadId = url.searchParams.get("id")
            if (req.method === "GET") {
              if (leadId) {
                const data = await getLead(env, leadId, slug)
                return send(res, 200, { ok: true, ...data })
              }
              const data = await listLeads(env, slug, url.searchParams.get("limit") || "200")
              return send(res, 200, { ok: true, ...data })
            }
            if (req.method === "POST") {
              const payload = JSON.parse((await readBody(req)) || "{}")
              const action = url.searchParams.get("action") || ""
              if (action === "bulk" || Array.isArray(payload.leads)) {
                const data = await bulkCreateLeads(env, payload, slug)
                return send(res, 201, { ok: true, ...data })
              }
              const data = await createLead(env, payload, slug)
              return send(res, 201, { ok: true, ...data })
            }
            if (req.method === "PATCH" || req.method === "PUT") {
              const payload = JSON.parse((await readBody(req)) || "{}")
              const data = await updateLead(env, leadId || payload.id, payload, slug)
              return send(res, 200, { ok: true, ...data })
            }
            if (req.method === "DELETE") {
              const data = await deleteLead(env, leadId, slug)
              return send(res, 200, { ok: true, ...data })
            }
            return send(res, 405, { ok: false, error: "Use GET, POST, PATCH, or DELETE" })
          }

          if (pathname === "/api/crm/streams") {
            if (req.method === "GET") {
              const data = await listStreams(env, slug)
              return send(res, 200, { ok: true, ...data })
            }
            if (req.method === "POST") {
              const payload = JSON.parse((await readBody(req)) || "{}")
              const data = await createStream(env, payload, slug)
              return send(res, 201, { ok: true, ...data })
            }
            if (req.method === "PATCH" || req.method === "PUT") {
              const payload = JSON.parse((await readBody(req)) || "{}")
              const id = url.searchParams.get("id") || payload.id
              const data = await updateStream(env, id, payload, slug)
              return send(res, 200, { ok: true, ...data })
            }
            if (req.method === "DELETE") {
              const id = url.searchParams.get("id")
              const data = await deleteStream(env, id, slug)
              return send(res, 200, { ok: true, ...data })
            }
            return send(res, 405, { ok: false, error: "Use GET, POST, PATCH, or DELETE" })
          }

          if (pathname === "/api/crm/notes") {
            const action = url.searchParams.get("action") || ""
            const noteId = url.searchParams.get("id")
            if (req.method === "GET") {
              const data = await getNotepad(env, slug)
              return send(res, 200, { ok: true, ...data })
            }
            if (req.method === "POST") {
              const payload = JSON.parse((await readBody(req)) || "{}")
              if (action === "settings") {
                const data = await updateNotepadSettings(env, payload, slug)
                return send(res, 200, { ok: true, ...data })
              }
              if (action === "scratch") {
                const data = await saveScratch(env, payload, slug)
                return send(res, 200, { ok: true, ...data })
              }
              const data = await createNote(env, payload, slug)
              return send(res, 201, { ok: true, ...data })
            }
            if (req.method === "PATCH" || req.method === "PUT") {
              const payload = JSON.parse((await readBody(req)) || "{}")
              if (action === "settings") {
                const data = await updateNotepadSettings(env, payload, slug)
                return send(res, 200, { ok: true, ...data })
              }
              if (action === "scratch") {
                const data = await saveScratch(env, payload, slug)
                return send(res, 200, { ok: true, ...data })
              }
              const data = await updateNote(env, noteId || payload.id, payload, slug)
              return send(res, 200, { ok: true, ...data })
            }
            if (req.method === "DELETE") {
              const data = await deleteNote(env, noteId, slug)
              return send(res, 200, { ok: true, ...data })
            }
            return send(res, 405, { ok: false, error: "Use GET, POST, PATCH, or DELETE" })
          }

          if (pathname === "/api/crm/jobs" && req.method === "GET") {
            const data = await listJobs(
              env,
              slug,
              url.searchParams.get("status") || "pending",
              url.searchParams.get("limit") || "50",
            )
            return send(res, 200, { ok: true, ...data })
          }

          if (pathname === "/api/crm/activity" && req.method === "GET") {
            const data = await listActivities(env, slug, url.searchParams.get("limit") || "30")
            return send(res, 200, { ok: true, ...data })
          }

          if (pathname === "/api/crm/cron") {
            if (req.method !== "POST") {
              return send(res, 405, {
                ok: false,
                error: "Use POST",
                usage: { method: "POST", path: "/api/crm/cron", body: { limit: 25 } },
              })
            }
            let payload = {}
            try {
              payload = JSON.parse((await readBody(req)) || "{}")
            } catch {
              payload = {}
            }
            const result = await runCron(env, payload)
            return send(res, 200, result)
          }

          if (pathname === "/api/crm/send-now" && req.method === "POST") {
            const payload = JSON.parse((await readBody(req)) || "{}")
            const leadId = payload.leadId || payload.lead_id || null
            if (leadId) {
              const sql = sqlClient(env)
              await sql`
                update scheduled_jobs
                set scheduled_at = now(),
                    status = 'pending',
                    last_error = null,
                    updated_at = now()
                where lead_id = ${leadId}
                  and status = 'pending'
                  and id = (
                    select id from scheduled_jobs
                    where lead_id = ${leadId} and status = 'pending'
                    order by scheduled_at asc
                    limit 1
                  )
              `
            }
            const result = await runCron(env, { limit: payload.limit || 25 })
            return send(res, 200, { ok: true, ...result })
          }

          return send(res, 404, { ok: false, error: "Unknown CRM route" })
        } catch (error) {
          console.error("crm api failed", pathname, error)
          const message = error instanceof Error ? error.message : "CRM API failed"
          const authStatus = authErrorStatus(error)
          if (authStatus === 401 || authStatus === 403 || authStatus === 404) {
            return send(res, authStatus, { ok: false, error: message })
          }
          const status = /required|valid email|already exists|unsubscribe/i.test(message) ? 400 : 500
          return send(res, status, { ok: false, error: message })
        }
      })
    },
  }
}
