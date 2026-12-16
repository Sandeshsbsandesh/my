import { corsJson } from "../../_lib/crm-db.js"
import { withOrgAuth } from "../../_lib/crm-request-auth.js"
import {
  createNote,
  deleteNote,
  getNotepad,
  saveScratch,
  updateNote,
  updateNotepadSettings,
} from "../../_lib/crm-notes.js"

export async function onRequest(context) {
  return withOrgAuth(context, async ({ request, env, slug, url, access }) => {
    try {
      const action = url.searchParams.get("action") || ""
      const noteId = url.searchParams.get("id")

      if (request.method === "GET") {
        const data = await getNotepad(env, slug, access.org)
        return corsJson(200, { ok: true, ...data })
      }

      if (request.method === "POST") {
        const payload = await request.json().catch(() => ({}))
        if (action === "settings") {
          const data = await updateNotepadSettings(env, payload, slug, access.org)
          return corsJson(200, { ok: true, ...data })
        }
        if (action === "scratch") {
          const data = await saveScratch(env, payload, slug, access.org)
          return corsJson(200, { ok: true, ...data })
        }
        const data = await createNote(env, payload, slug, access.org)
        return corsJson(201, { ok: true, ...data })
      }

      if (request.method === "PATCH" || request.method === "PUT") {
        const payload = await request.json().catch(() => ({}))
        if (action === "settings") {
          const data = await updateNotepadSettings(env, payload, slug, access.org)
          return corsJson(200, { ok: true, ...data })
        }
        if (action === "scratch") {
          const data = await saveScratch(env, payload, slug, access.org)
          return corsJson(200, { ok: true, ...data })
        }
        const id = noteId || payload.id
        const data = await updateNote(env, id, payload, slug, access.org)
        return corsJson(200, { ok: true, ...data })
      }

      if (request.method === "DELETE") {
        const data = await deleteNote(env, noteId, slug, access.org)
        return corsJson(200, { ok: true, ...data })
      }

      return corsJson(405, { ok: false, error: "Use GET, POST, PATCH, or DELETE" })
    } catch (error) {
      console.error("crm notes failed", error)
      const message = error instanceof Error ? error.message : "Notes failed"
      const status = /required|not found|empty/i.test(message) ? 400 : 500
      return corsJson(status, { ok: false, error: message })
    }
  })
}
