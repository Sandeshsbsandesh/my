import { authHeaders, clearSession } from "./auth-client"
import { getActiveWorkspaceSlug } from "./workspaces"

export type DesignType =
  | "visiting_cards"
  | "brochures"
  | "flyers"
  | "posters"
  | "banners"
  | "invitations"
  | "stationery"
  | "packaging"

export type DesignApprovalStatus =
  | "requested"
  | "in_design"
  | "pending_approval"
  | "changes_requested"
  | "approved"
  | "archived"

export type PrintOrderStatus =
  | "draft"
  | "confirmed"
  | "with_vendor"
  | "production"
  | "quality_check"
  | "dispatch"
  | "delivered"
  | "cancelled"

export type DesignVersion = {
  id: string
  designId: string
  versionNumber: number
  artworkUrl: string | null
  previewNotes: string
  createdBy: string | null
  createdAt?: string
}

export type DesignProject = {
  id: string
  title: string
  designType: DesignType | string
  brandName: string | null
  clientName: string | null
  campaignId: string | null
  campaignName: string | null
  assignedDesigner: string | null
  currentVersion: number
  approvalStatus: DesignApprovalStatus | string
  notes: string | null
  latest?: DesignVersion | null
  printOrderCount?: number
}

export type PrintVendor = {
  id: string
  name: string
  contactName: string | null
  email: string | null
  phone: string | null
  city: string | null
  notes: string | null
  isActive: boolean
}

export type PrintOrder = {
  id: string
  designId: string
  designTitle: string | null
  designType: string | null
  brandName: string | null
  vendorId: string | null
  vendorName: string | null
  quantity: number
  paperType: string | null
  sizeLabel: string | null
  finishing: string | null
  unitCostInr: number
  totalAmountInr: number
  deliveryDate: string | null
  trackingCode: string | null
  orderStatus: PrintOrderStatus | string
  notes: string | null
}

export const DESIGN_TYPE_LABELS: Record<string, string> = {
  visiting_cards: "Visiting Cards",
  brochures: "Brochures",
  flyers: "Flyers",
  posters: "Posters",
  banners: "Banners",
  invitations: "Invitations",
  stationery: "Business Stationery",
  packaging: "Packaging Designs",
}

export const ORDER_STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  confirmed: "Confirmed",
  with_vendor: "Vendor received",
  production: "Production",
  quality_check: "Quality check",
  dispatch: "Dispatch",
  delivered: "Delivered",
  cancelled: "Cancelled",
}

function apiUrl(path: string) {
  return new URL(path, `${window.location.origin}${import.meta.env.BASE_URL}`).toString()
}

function orgPath(path: string, extra: Record<string, string> = {}) {
  const org = getActiveWorkspaceSlug()
  if (!org) throw new Error("Select a workspace first")
  const params = new URLSearchParams({ org, ...extra })
  return `${path}?${params.toString()}`
}

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(apiUrl(path), {
    ...init,
    headers: {
      "content-type": "application/json",
      ...(await authHeaders()),
      ...(init?.headers || {}),
    },
  })
  if (response.status === 401) {
    clearSession()
    window.location.assign(`/login?next=${encodeURIComponent(window.location.pathname)}`)
    throw new Error("Unauthorized")
  }
  const payload = (await response.json().catch(() => null)) as T & { ok?: boolean; error?: string }
  if (!response.ok || payload?.ok === false) {
    throw new Error(payload?.error || `Request failed (${response.status})`)
  }
  return payload
}

export async function fetchDesignPrintOverview() {
  return api<{ ok: true; metrics: Record<string, number> }>(
    orgPath("/api/crm/design-print", { action: "overview" }),
  )
}

export async function fetchDesignProjects(filters: Record<string, string> = {}) {
  return api<{ ok: true; designs: DesignProject[] }>(
    orgPath("/api/crm/design-print", { action: "designs", ...filters }),
  )
}

export async function fetchDesignDetail(id: string) {
  return api<{ ok: true; design: DesignProject; versions: DesignVersion[]; orders: PrintOrder[] }>(
    orgPath("/api/crm/design-print", { action: "design", id }),
  )
}

export async function createDesign(input: Record<string, unknown>) {
  return api<{ ok: true; design: DesignProject; versions: DesignVersion[]; orders: PrintOrder[] }>(
    orgPath("/api/crm/design-print", { action: "design-create" }),
    { method: "POST", body: JSON.stringify(input) },
  )
}

export async function reviseDesign(id: string, input: Record<string, unknown>) {
  return api<{ ok: true; design: DesignProject; versions: DesignVersion[]; message?: string }>(
    orgPath("/api/crm/design-print", { action: "design-revise", id }),
    { method: "POST", body: JSON.stringify(input) },
  )
}

export async function setDesignStatus(id: string, approvalStatus: DesignApprovalStatus) {
  return api<{ ok: true; design: DesignProject }>(
    orgPath("/api/crm/design-print", { action: "design-approve", id }),
    { method: "POST", body: JSON.stringify({ approvalStatus }) },
  )
}

export async function fetchPrintOrders(filters: Record<string, string> = {}) {
  return api<{ ok: true; orders: PrintOrder[] }>(
    orgPath("/api/crm/design-print", { action: "orders", ...filters }),
  )
}

export async function createPrintOrder(input: Record<string, unknown>) {
  return api<{ ok: true; order: PrintOrder }>(
    orgPath("/api/crm/design-print", { action: "order-create" }),
    { method: "POST", body: JSON.stringify(input) },
  )
}

export async function setPrintOrderStatus(id: string, orderStatus: PrintOrderStatus, extra: Record<string, unknown> = {}) {
  return api<{ ok: true; order: PrintOrder }>(
    orgPath("/api/crm/design-print", { action: "order-status", id }),
    { method: "POST", body: JSON.stringify({ orderStatus, ...extra }) },
  )
}

export async function advancePrintOrder(id: string) {
  return api<{ ok: true; order: PrintOrder }>(
    orgPath("/api/crm/design-print", { action: "order-advance", id }),
    { method: "POST", body: "{}" },
  )
}

export async function fetchPrintVendors() {
  return api<{ ok: true; vendors: PrintVendor[] }>(
    orgPath("/api/crm/design-print", { action: "vendors" }),
  )
}

export async function createPrintVendor(input: Record<string, unknown>) {
  return api<{ ok: true; vendor: PrintVendor }>(
    orgPath("/api/crm/design-print", { action: "vendor-create" }),
    { method: "POST", body: JSON.stringify(input) },
  )
}
