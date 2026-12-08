import { corsJson } from "../../_lib/crm-db.js"
import { withOrgAuth } from "../../_lib/crm-request-auth.js"
import {
  advancePrintOrder,
  createDesignProject,
  createPrintOrder,
  createPrintVendor,
  getDesignPrintOverview,
  getDesignProject,
  listDesignProjects,
  listPrintOrders,
  listPrintVendors,
  reviseDesignProject,
  setDesignApproval,
  setPrintOrderStatus,
} from "../../_lib/crm-design-print.js"

function statusOf(error) {
  return error?.status && Number.isFinite(error.status) ? error.status : 500
}

export async function onRequest(context) {
  return withOrgAuth(context, async ({ request, env, slug, url }) => {
    try {
      const action = url.searchParams.get("action") || "overview"
      const id = url.searchParams.get("id") || ""

      if (request.method === "GET") {
        if (action === "overview") {
          const data = await getDesignPrintOverview(env, slug)
          return corsJson(200, { ok: true, ...data })
        }
        if (action === "designs") {
          const data = await listDesignProjects(env, slug, {
            type: url.searchParams.get("type") || "",
            status: url.searchParams.get("status") || "",
            q: url.searchParams.get("q") || "",
          })
          return corsJson(200, { ok: true, ...data })
        }
        if (action === "design" && id) {
          const data = await getDesignProject(env, id, slug)
          return corsJson(200, { ok: true, ...data })
        }
        if (action === "orders") {
          const data = await listPrintOrders(env, slug, {
            status: url.searchParams.get("status") || "",
            designId: url.searchParams.get("designId") || "",
          })
          return corsJson(200, { ok: true, ...data })
        }
        if (action === "vendors") {
          const data = await listPrintVendors(env, slug)
          return corsJson(200, { ok: true, ...data })
        }
        const data = await getDesignPrintOverview(env, slug)
        return corsJson(200, { ok: true, ...data })
      }

      if (request.method === "POST") {
        const payload = await request.json().catch(() => ({}))

        if (action === "design-create") {
          const data = await createDesignProject(env, payload, slug)
          return corsJson(201, { ok: true, ...data })
        }
        if (action === "design-revise" && id) {
          const data = await reviseDesignProject(env, id, payload, slug)
          return corsJson(200, { ok: true, ...data })
        }
        if (action === "design-approve" && id) {
          const data = await setDesignApproval(env, id, payload.approvalStatus || payload.status, slug)
          return corsJson(200, { ok: true, ...data })
        }
        if (action === "order-create") {
          const data = await createPrintOrder(env, payload, slug)
          return corsJson(201, { ok: true, ...data })
        }
        if (action === "order-status" && id) {
          const data = await setPrintOrderStatus(env, id, payload.orderStatus || payload.status, payload, slug)
          return corsJson(200, { ok: true, ...data })
        }
        if (action === "order-advance" && id) {
          const data = await advancePrintOrder(env, id, slug)
          return corsJson(200, { ok: true, ...data })
        }
        if (action === "vendor-create") {
          const data = await createPrintVendor(env, payload, slug)
          return corsJson(201, { ok: true, ...data })
        }

        return corsJson(400, { ok: false, error: "Unknown action" })
      }

      return corsJson(405, { ok: false, error: "Use GET or POST" })
    } catch (error) {
      console.error("crm design-print failed", error)
      return corsJson(statusOf(error), {
        ok: false,
        error: error instanceof Error ? error.message : "Design & Print failed",
      })
    }
  })
}
