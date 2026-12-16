import { authHeaders, clearSession } from "./auth-client"
import { getActiveWorkspaceSlug } from "./workspaces"

export type PublishStatus =
  | "draft"
  | "pending_approval"
  | "approved"
  | "scheduled"
  | "publishing"
  | "published"
  | "failed"

export type PublishPost = {
  id: string
  contentId: string | null
  title: string
  caption: string
  hashtags: string
  mediaUrl: string | null
  platform: string
  status: PublishStatus | string
  scheduledAt: string | null
  publishedAt: string | null
  externalPostId: string | null
  failReason: string | null
  campaignName: string | null
  createdBy: string | null
  createdAt?: string
  updatedAt?: string
}

export const PUBLISH_STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  pending_approval: "Pending Approval",
  approved: "Approved",
  scheduled: "Scheduled",
  publishing: "Publishing",
  published: "Published",
  failed: "Failed",
}

export const PUBLISH_PLATFORMS = [
  "instagram",
  "facebook",
  "youtube",
  "linkedin",
  "twitter",
  "tiktok",
] as const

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

export async function fetchPublisherOverview() {
  return api<{ ok: true; metrics: Record<string, number> }>(
    orgPath("/api/crm/publisher", { action: "overview" }),
  )
}

export async function fetchPublishQueue(filters: Record<string, string> = {}) {
  return api<{ ok: true; posts: PublishPost[] }>(orgPath("/api/crm/publisher", filters))
}

export async function fetchPublishCalendar(from: string, to: string) {
  return api<{ ok: true; posts: PublishPost[] }>(
    orgPath("/api/crm/publisher", { action: "calendar", from, to }),
  )
}

export async function createPublishPost(input: Record<string, unknown>) {
  return api<{ ok: true; post: PublishPost }>(orgPath("/api/crm/publisher"), {
    method: "POST",
    body: JSON.stringify(input),
  })
}

export async function enqueueFromContent(contentId: string, input: Record<string, unknown> = {}) {
  return api<{ ok: true; post: PublishPost }>(
    orgPath("/api/crm/publisher", { action: "enqueue" }),
    { method: "POST", body: JSON.stringify({ contentId, ...input }) },
  )
}

export async function updatePublishPost(id: string, input: Record<string, unknown>) {
  return api<{ ok: true; post: PublishPost }>(
    orgPath("/api/crm/publisher", { action: "update", id }),
    { method: "POST", body: JSON.stringify(input) },
  )
}

export async function setPublishPostStatus(
  id: string,
  status: PublishStatus,
  extra: Record<string, unknown> = {},
) {
  return api<{ ok: true; post: PublishPost }>(
    orgPath("/api/crm/publisher", { action: "status", id }),
    { method: "POST", body: JSON.stringify({ status, ...extra }) },
  )
}

export async function publishPostNow(id: string) {
  return api<{ ok: true; post: PublishPost; message?: string }>(
    orgPath("/api/crm/publisher", { action: "publish", id }),
    { method: "POST", body: "{}" },
  )
}
