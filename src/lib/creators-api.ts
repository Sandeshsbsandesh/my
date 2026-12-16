import { authHeaders, clearSession } from "./auth-client"
import { getActiveWorkspaceSlug } from "./workspaces"

export type BrandKit = {
  id?: string | null
  brandName: string
  logoUrl: string
  primaryColor: string
  secondaryColor: string
  fontHeading: string
  fontBody: string
  tone: string
  audience: string
  objectives: string
  instagram: string
  facebook: string
  youtube: string
  linkedin: string
  videosTotal?: number
  aiVideosTotal?: number
  boostsTotal?: number
  printOrdersTotal?: number
  updatedAt?: string
}

export type UsageMeter = { used: number; total: number }

export type CreatorsUsage = {
  videos: UsageMeter
  aiVideos: UsageMeter
  boosts: UsageMeter
  printOrders: UsageMeter
}

export type CreatorsAnalytics = Record<string, number>

export type CreatorsApproval = {
  id: string
  source: "content" | "publisher" | "design" | string
  module: string
  title: string
  status: "pending" | "changes" | string
  meta?: string
  href: string
  updatedAt?: string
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

export async function fetchCreatorsOverview() {
  return api<{
    ok: true
    brandKit: BrandKit
    usage: CreatorsUsage
    analytics: CreatorsAnalytics
  }>(orgPath("/api/crm/creators", { action: "overview" }))
}

export async function fetchBrandKit() {
  return api<{ ok: true; brandKit: BrandKit }>(orgPath("/api/crm/creators", { action: "brand" }))
}

export async function saveBrandKit(input: Partial<BrandKit>) {
  return api<{ ok: true; brandKit: BrandKit }>(
    orgPath("/api/crm/creators", { action: "brand-save" }),
    { method: "POST", body: JSON.stringify(input) },
  )
}

export async function fetchCreatorsApprovals() {
  return api<{ ok: true; approvals: CreatorsApproval[] }>(
    orgPath("/api/crm/creators", { action: "approvals" }),
  )
}

export async function decideCreatorsApproval(
  source: string,
  id: string,
  decision: "approve" | "changes",
) {
  return api<{ ok: true; status: string }>(
    orgPath("/api/crm/creators", { action: "approval-decide" }),
    { method: "POST", body: JSON.stringify({ source, id, decision }) },
  )
}

export const EMPTY_BRAND_KIT: BrandKit = {
  brandName: "",
  logoUrl: "",
  primaryColor: "#f04420",
  secondaryColor: "#1c1f2a",
  fontHeading: "Bricolage Grotesque",
  fontBody: "DM Sans",
  tone: "Warm, clear, confident",
  audience: "",
  objectives: "",
  instagram: "",
  facebook: "",
  youtube: "",
  linkedin: "",
}
