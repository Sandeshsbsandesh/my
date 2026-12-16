import { authHeaders, clearSession } from "./auth-client"
import { getActiveWorkspaceSlug } from "./workspaces"

export type CampaignStatus = "draft" | "upcoming" | "active" | "completed" | "archived"
export type ActivityStatus = "pending" | "in_progress" | "done"

export type CampaignLinks = {
  contentItems: number
  collaborations: number
  scheduledPosts: number
  ads: number
  adSpend: number
  prReleases: number
}

export type CampaignActivity = {
  id: string
  campaignId: string
  activityType: string
  title: string
  detail: string
  status: ActivityStatus | string
  sortOrder: number
  modulePath: string | null
}

export type MarketingCampaign = {
  id: string
  name: string
  brandName: string | null
  objective: string
  platforms: string[]
  startsOn: string | null
  endsOn: string | null
  budgetInr: number
  targetAudience: string | null
  assignedTeam: string | null
  status: CampaignStatus | string
  notes: string | null
  reach: number
  engagement: number
  conversions: number
  spendInr: number
  pendingTasks?: number
  links?: CampaignLinks
  createdAt?: string
  updatedAt?: string
}

export const OBJECTIVE_LABELS: Record<string, string> = {
  brand_awareness: "Brand Awareness",
  engagement: "Engagement",
  traffic: "Traffic",
  leads: "Leads",
  sales: "Sales",
  product_launch: "Product Launch",
  event: "Event",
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

export async function fetchCampaignOverview() {
  return api<{ ok: true; metrics: Record<string, number> }>(
    orgPath("/api/crm/campaigns", { action: "overview" }),
  )
}

export async function fetchCampaigns(filters: Record<string, string> = {}) {
  return api<{ ok: true; campaigns: MarketingCampaign[] }>(
    orgPath("/api/crm/campaigns", filters),
  )
}

export async function fetchCampaignDetail(id: string) {
  return api<{ ok: true; campaign: MarketingCampaign; activities: CampaignActivity[] }>(
    orgPath("/api/crm/campaigns", { action: "detail", id }),
  )
}

export async function createCampaign(input: Record<string, unknown>) {
  return api<{ ok: true; campaign: MarketingCampaign; activities: CampaignActivity[] }>(
    orgPath("/api/crm/campaigns"),
    { method: "POST", body: JSON.stringify(input) },
  )
}

export async function updateCampaign(id: string, input: Record<string, unknown>) {
  return api<{ ok: true; campaign: MarketingCampaign; activities: CampaignActivity[] }>(
    orgPath("/api/crm/campaigns", { action: "update", id }),
    { method: "POST", body: JSON.stringify(input) },
  )
}

export async function updateCampaignActivity(activityId: string, input: Record<string, unknown>) {
  return api<{ ok: true; activity: CampaignActivity }>(
    orgPath("/api/crm/campaigns", { action: "activity", id: activityId }),
    { method: "POST", body: JSON.stringify(input) },
  )
}

export async function refreshCampaignPerformance(id: string) {
  return api<{ ok: true; campaign: MarketingCampaign; activities: CampaignActivity[] }>(
    orgPath("/api/crm/campaigns", { action: "refresh", id }),
    { method: "POST", body: "{}" },
  )
}
