import { corsJson } from "../../_lib/crm-db.js"
import {
  createSequence,
  deleteSequence,
  duplicateSequence,
  getSequenceGraph,
  planSequenceRun,
  saveSequenceGraph,
  testRunGraph,
} from "../../_lib/crm-sequence-graph.js"
import {
  getSequenceDetail,
  listSequences,
  resetSequenceToTemplate,
  setDefaultSequence,
  updateSequenceSteps,
} from "../../_lib/crm-service.js"

export async function onRequest(context) {
  if (context.request.method === "OPTIONS") return corsJson(204, {})

  const url = new URL(context.request.url)
  const slug = url.searchParams.get("org") || "goodkarma"
  const sequenceId = url.searchParams.get("id")
  const action = url.searchParams.get("action") || ""

  try {
    if (context.request.method === "GET") {
      if (sequenceId && action === "graph") {
        const data = await getSequenceGraph(context.env, sequenceId, slug)
        return corsJson(200, { ok: true, ...data })
      }
      if (sequenceId && action === "plan") {
        const data = await planSequenceRun(context.env, sequenceId, slug)
        return corsJson(200, { ok: true, ...data })
      }
      if (sequenceId) {
        const data = await getSequenceDetail(context.env, sequenceId, slug)
        return corsJson(200, { ok: true, ...data })
      }
      const data = await listSequences(context.env, slug)
      return corsJson(200, { ok: true, ...data })
    }

    if (context.request.method === "POST" || context.request.method === "PUT" || context.request.method === "PATCH") {
      const payload = await context.request.json().catch(() => ({}))

      if (action === "create") {
        const data = await createSequence(context.env, payload, slug)
        return corsJson(200, { ok: true, ...data })
      }

      if (!sequenceId) return corsJson(400, { ok: false, error: "id query param is required" })

      if (action === "default") {
        const data = await setDefaultSequence(context.env, sequenceId, slug)
        return corsJson(200, { ok: true, ...data })
      }
      if (action === "reset") {
        const data = await resetSequenceToTemplate(context.env, sequenceId, slug)
        return corsJson(200, { ok: true, ...data })
      }
      if (action === "graph") {
        const data = await saveSequenceGraph(context.env, sequenceId, payload, slug)
        return corsJson(200, { ok: true, ...data })
      }
      if (action === "duplicate") {
        const data = await duplicateSequence(context.env, sequenceId, slug)
        return corsJson(200, { ok: true, ...data })
      }
      if (action === "test-run") {
        const detail = await getSequenceGraph(context.env, sequenceId, slug)
        const result = testRunGraph(detail.graph, payload.lead || {})
        return corsJson(200, { ok: true, ...result, sequenceId })
      }
      if (action === "delete") {
        const data = await deleteSequence(context.env, sequenceId, slug)
        return corsJson(200, { ok: true, ...data })
      }

      // Legacy linear step update still supported
      if (payload.steps) {
        const data = await updateSequenceSteps(context.env, sequenceId, payload, slug)
        return corsJson(200, { ok: true, ...data })
      }

      const data = await saveSequenceGraph(context.env, sequenceId, payload, slug)
      return corsJson(200, { ok: true, ...data })
    }

    if (context.request.method === "DELETE") {
      if (!sequenceId) return corsJson(400, { ok: false, error: "id query param is required" })
      const data = await deleteSequence(context.env, sequenceId, slug)
      return corsJson(200, { ok: true, ...data })
    }

    return corsJson(405, { ok: false, error: "Use GET, POST, PUT, PATCH, or DELETE" })
  } catch (error) {
    console.error("crm sequences failed", error)
    const message = error instanceof Error ? error.message : "Sequences request failed"
    const status = /required|not found|custom|Cannot delete/i.test(message) ? 400 : 500
    return corsJson(status, { ok: false, error: message })
  }
}
