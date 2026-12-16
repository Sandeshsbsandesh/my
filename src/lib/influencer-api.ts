import { authHeaders, clearSession } from "./auth-client"
import { getActiveWorkspaceSlug } from "./workspaces"

export type InfluencerPlatform = {
  network: string
  handle: string
  url?: string
  followers?: number
}

export type Influencer = {
  id: string
  name: string
  email: string | null
  phone: string | null
  niche: string | null
  category: string | null
  locationCity: string | null
  locationRegion: string | null
  platforms: InfluencerPlatform[]
  followers: number
  engagementRate: number
  pricingInr: number | null
  bankDetails: Record<string, unknown>
  portfolioUrls: string[]
  notes: string
  status: string
  createdAt?: string
}

export type Collaboration = {
  id: string
  influencerId: string
  influencerName: string | null
  campaignId: string | null
  campaignName: string
  deliverables: string
  paymentInr: number
  status: string
  contentUrls: string[]
  notes: string
  createdAt?: string
}

export type InfluencerOverview = {
  totalInfluencers: number
  activeCollaborations: number
  pendingProposals: number
  campaignsWithInfluencers: number
  totalSpend: number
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

export async function fetchInfluencerOverview() {
  return api<{ ok: true; metrics: InfluencerOverview }>(orgPath("/api/crm/influencers", { action: "overview" }))
}

export async function fetchInfluencers(filters: Record<string, string> = {}) {
  return api<{ ok: true; influencers: Influencer[] }>(orgPath("/api/crm/influencers", filters))
}

export async function createInfluencer(input: Partial<Influencer> & { name: string; city?: string }) {
  return api<{ ok: true; influencer: Influencer }>(orgPath("/api/crm/influencers"), {
    method: "POST",
    body: JSON.stringify({
      ...input,
      locationCity: input.locationCity || input.city,
    }),
  })
}

export async function updateInfluencer(id: string, input: Partial<Influencer>) {
  return api<{ ok: true; influencer: Influencer }>(orgPath("/api/crm/influencers", { id }), {
    method: "PATCH",
    body: JSON.stringify(input),
  })
}

export async function fetchCollaborations(filters: Record<string, string> = {}) {
  return api<{ ok: true; collaborations: Collaboration[] }>(
    orgPath("/api/crm/influencers", { action: "collaborations", ...filters }),
  )
}

export async function createCollaboration(input: {
  influencerId: string
  campaignName: string
  deliverables: string
  paymentInr: number
  status?: string
  notes?: string
  campaignId?: string
}) {
  return api<{ ok: true; collaboration: Collaboration }>(
    orgPath("/api/crm/influencers", { action: "collaboration" }),
    { method: "POST", body: JSON.stringify(input) },
  )
}

export async function updateCollaboration(id: string, input: Partial<Collaboration>) {
  return api<{ ok: true; collaboration: Collaboration }>(
    orgPath("/api/crm/influencers", { action: "collaboration", id }),
    { method: "PATCH", body: JSON.stringify(input) },
  )
}

export const COLLAB_FLOW = [
  "negotiation",
  "confirmed",
  "content_pending",
  "published",
  "payment_completed",
] as const
