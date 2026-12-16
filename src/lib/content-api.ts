import { authHeaders, clearSession } from "./auth-client"
import { getActiveWorkspaceSlug } from "./workspaces"

export type ContentType =
  | "social_post"
  | "carousel"
  | "reel"
  | "story"
  | "caption"
  | "blog"
  | "ad_creative"

export type ApprovalStatus =
  | "draft"
  | "pending_approval"
  | "changes_requested"
  | "approved"
  | "ready_to_publish"

export type ContentVersion = {
  id: string
  contentId: string
  versionNumber: number
  caption: string
  hashtags: string
  mediaUrl: string | null
  notes: string
  createdBy: string | null
  createdAt?: string
}

export type ContentItem = {
  id: string
  title: string
  brandName: string | null
  campaignId: string | null
  campaignName: string | null
  contentType: ContentType | string
  platform: string | null
  assignedTo: string | null
  currentVersion: number
  approvalStatus: ApprovalStatus | string
  createdAt?: string
  updatedAt?: string
  latest?: ContentVersion | null
}

export type ContentTemplate = {
  key: string
  title: string
  contentType: ContentType | string
  platform: string
  caption: string
  hashtags: string
}

export const CONTENT_TYPE_LABELS: Record<string, string> = {
  social_post: "Social Post",
  carousel: "Carousel",
  reel: "Reels / Shorts",
  story: "Stories",
  caption: "Captions",
  blog: "Blogs",
  ad_creative: "Ad Creatives",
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

export async function fetchContentOverview() {
  return api<{ ok: true; metrics: Record<string, number> }>(
    orgPath("/api/crm/content", { action: "overview" }),
  )
}

export async function fetchContentTemplates() {
  return api<{ ok: true; templates: ContentTemplate[] }>(
    orgPath("/api/crm/content", { action: "templates" }),
  )
}

export async function fetchContentItems(filters: Record<string, string> = {}) {
  return api<{ ok: true; items: ContentItem[] }>(orgPath("/api/crm/content", filters))
}

export async function fetchContentDetail(id: string) {
  return api<{ ok: true; item: ContentItem; versions: ContentVersion[] }>(
    orgPath("/api/crm/content", { action: "detail", id }),
  )
}

export async function createContent(input: Record<string, unknown>) {
  return api<{ ok: true; item: ContentItem }>(orgPath("/api/crm/content"), {
    method: "POST",
    body: JSON.stringify(input),
  })
}

export async function reviseContent(id: string, input: Record<string, unknown>) {
  return api<{ ok: true; item: ContentItem; message?: string }>(
    orgPath("/api/crm/content", { action: "revise", id }),
    { method: "POST", body: JSON.stringify(input) },
  )
}

export async function setContentStatus(id: string, approvalStatus: ApprovalStatus) {
  return api<{ ok: true; item: ContentItem }>(
    orgPath("/api/crm/content", { action: "approve", id }),
    { method: "POST", body: JSON.stringify({ approvalStatus }) },
  )
}
