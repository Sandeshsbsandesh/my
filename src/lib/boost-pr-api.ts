import { authHeaders, clearSession } from "./auth-client"
import { getActiveWorkspaceSlug } from "./workspaces"

export type AdPlatform = "facebook_ads" | "instagram_ads" | "google_ads" | "linkedin_ads"
export type BoostStatus = "draft" | "validating" | "live" | "paused" | "ended" | "failed"

export type BoostMetrics = {
  impressions: number
  reach: number
  clicks: number
  conversions: number
  spend: number
  cpc: number
  cpm: number
  ctr: number
  roas: number
}

export type BoostCampaign = {
  id: string
  brandName: string | null
  campaignId: string | null
  campaignName: string | null
  creativeTitle: string
  contentId: string | null
  publishId: string | null
  adPlatform: AdPlatform | string
  adAccount: string | null
  audience: string
  budgetInr: number
  startsOn: string | null
  endsOn: string | null
  objective: string
  status: BoostStatus | string
  externalCampaignId: string | null
  externalAdId: string | null
  failReason: string | null
  metrics: BoostMetrics
  createdAt?: string
  updatedAt?: string
}

export type PrContact = {
  id: string
  name: string
  outlet: string | null
  beat: string | null
  email: string | null
  phone: string | null
  city: string | null
  notes: string | null
}

export type PrRelease = {
  id: string
  title: string
  brandName: string | null
  campaignName: string | null
  body: string
  status: string
  distributedAt: string | null
}

export type PrOutreach = {
  id: string
  releaseId: string | null
  contactId: string | null
  status: string
  responseNotes: string | null
  sentAt: string | null
  contactName: string | null
  outlet: string | null
  releaseTitle: string | null
}

export type PrCoverage = {
  id: string
  releaseId: string | null
  outlet: string
  headline: string
  url: string | null
  publishedOn: string | null
  sentiment: string
  notes: string | null
}

export const AD_PLATFORM_LABELS: Record<string, string> = {
  facebook_ads: "Facebook Ads",
  instagram_ads: "Instagram Ads",
  google_ads: "Google Ads",
  linkedin_ads: "LinkedIn Ads",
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

export async function fetchBoostPrOverview() {
  return api<{ ok: true; metrics: Record<string, number> }>(
    orgPath("/api/crm/boost-pr", { action: "overview" }),
  )
}

export async function fetchBoostCampaigns(filters: Record<string, string> = {}) {
  return api<{ ok: true; campaigns: BoostCampaign[] }>(
    orgPath("/api/crm/boost-pr", { action: "boosts", ...filters }),
  )
}

export async function createBoost(input: Record<string, unknown>) {
  return api<{ ok: true; campaign: BoostCampaign }>(
    orgPath("/api/crm/boost-pr", { action: "boost-create" }),
    { method: "POST", body: JSON.stringify(input) },
  )
}

export async function launchBoost(id: string) {
  return api<{ ok: true; campaign: BoostCampaign; message?: string }>(
    orgPath("/api/crm/boost-pr", { action: "boost-launch", id }),
    { method: "POST", body: "{}" },
  )
}

export async function refreshBoost(id: string) {
  return api<{ ok: true; campaign: BoostCampaign; message?: string }>(
    orgPath("/api/crm/boost-pr", { action: "boost-refresh", id }),
    { method: "POST", body: "{}" },
  )
}

export async function setBoostStatus(id: string, status: BoostStatus, extra: Record<string, unknown> = {}) {
  return api<{ ok: true; campaign: BoostCampaign }>(
    orgPath("/api/crm/boost-pr", { action: "boost-status", id }),
    { method: "POST", body: JSON.stringify({ status, ...extra }) },
  )
}

export async function fetchPrContacts(q = "") {
  return api<{ ok: true; contacts: PrContact[] }>(
    orgPath("/api/crm/boost-pr", { action: "contacts", ...(q ? { q } : {}) }),
  )
}

export async function createPrContact(input: Record<string, unknown>) {
  return api<{ ok: true; contact: PrContact }>(
    orgPath("/api/crm/boost-pr", { action: "contact-create" }),
    { method: "POST", body: JSON.stringify(input) },
  )
}

export async function fetchPrReleases() {
  return api<{ ok: true; releases: PrRelease[] }>(
    orgPath("/api/crm/boost-pr", { action: "releases" }),
  )
}

export async function createPrRelease(input: Record<string, unknown>) {
  return api<{ ok: true; release: PrRelease }>(
    orgPath("/api/crm/boost-pr", { action: "release-create" }),
    { method: "POST", body: JSON.stringify(input) },
  )
}

export async function updatePrRelease(id: string, input: Record<string, unknown>) {
  return api<{ ok: true; release: PrRelease }>(
    orgPath("/api/crm/boost-pr", { action: "release-update", id }),
    { method: "POST", body: JSON.stringify(input) },
  )
}

export async function distributePrRelease(id: string, contactIds: string[] = []) {
  return api<{ ok: true; outreach: PrOutreach[]; message?: string }>(
    orgPath("/api/crm/boost-pr", { action: "release-distribute", id }),
    { method: "POST", body: JSON.stringify({ contactIds }) },
  )
}

export async function fetchPrOutreach() {
  return api<{ ok: true; outreach: PrOutreach[] }>(
    orgPath("/api/crm/boost-pr", { action: "outreach" }),
  )
}

export async function updatePrOutreach(id: string, input: Record<string, unknown>) {
  return api<{ ok: true; outreach: PrOutreach }>(
    orgPath("/api/crm/boost-pr", { action: "outreach-update", id }),
    { method: "POST", body: JSON.stringify(input) },
  )
}

export async function fetchPrCoverage() {
  return api<{ ok: true; coverage: PrCoverage[] }>(
    orgPath("/api/crm/boost-pr", { action: "coverage" }),
  )
}

export async function createPrCoverage(input: Record<string, unknown>) {
  return api<{ ok: true; coverage: PrCoverage }>(
    orgPath("/api/crm/boost-pr", { action: "coverage-create" }),
    { method: "POST", body: JSON.stringify(input) },
  )
}
