import { authHeaders, clearSession, getStoredToken } from "./auth-client"

export type Workspace = {
  id: string
  name: string
  slug: string
  createdAt: string
  role?: string
  timezone?: string
  logoUrl?: string
  /** Optional customer / brand site URL for this workspace. */
  websiteUrl?: string
}

export type WorkspaceBranding = {
  logoUrl: string
  website: string
  email: string
  phone: string
  address: string
  city: string
  state: string
  country: string
  tagline: string
  about: string
}

export type WorkspaceProfile = {
  id: string
  name: string
  slug: string
  timezone: string
  branding: WorkspaceBranding
  updatedAt?: string
}

export const EMPTY_WORKSPACE_BRANDING: WorkspaceBranding = {
  logoUrl: "",
  website: "",
  email: "",
  phone: "",
  address: "",
  city: "",
  state: "",
  country: "",
  tagline: "",
  about: "",
}

const ACTIVE_KEY = "zebriyo-active-workspace"
const WEBSITE_KEY = "zebriyo-workspace-websites"

export const WORKSPACE_CHANGE_EVENT = "zebriyo-workspace-change"

function apiUrl(path: string) {
  return new URL(path, `${window.location.origin}${import.meta.env.BASE_URL}`).toString()
}

function readWebsiteMap(): Record<string, string> {
  try {
    const raw = localStorage.getItem(WEBSITE_KEY)
    if (!raw) return {}
    return JSON.parse(raw) as Record<string, string>
  } catch {
    return {}
  }
}

function writeWebsiteMap(map: Record<string, string>) {
  try {
    localStorage.setItem(WEBSITE_KEY, JSON.stringify(map))
  } catch {
    /* ignore */
  }
}

function notifyWorkspaceChange(workspace: Workspace) {
  if (typeof window === "undefined") return
  window.dispatchEvent(new CustomEvent(WORKSPACE_CHANGE_EVENT, { detail: workspace }))
}

export function getActiveWorkspaceId(): string {
  if (typeof window === "undefined") return ""
  try {
    return localStorage.getItem(ACTIVE_KEY) || ""
  } catch {
    return ""
  }
}

export function setActiveWorkspaceId(id: string) {
  try {
    localStorage.setItem(ACTIVE_KEY, id)
  } catch {
    /* ignore */
  }
}

export function normalizeWebsiteUrl(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return ""
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  return `https://${trimmed}`
}

async function fetchWorkspaces(): Promise<Workspace[]> {
  const token = getStoredToken()
  if (!token) return []
  const response = await fetch(apiUrl("/api/crm/workspaces"), {
    headers: { ...(await authHeaders()) },
  })
  if (response.status === 401) {
    clearSession()
    return []
  }
  const payload = (await response.json().catch(() => null)) as {
    ok?: boolean
    workspaces?: Workspace[]
    error?: string
  }
  if (!response.ok || payload?.ok === false) {
    throw new Error(payload?.error || `Workspaces failed (${response.status})`)
  }
  const sites = readWebsiteMap()
  return (payload.workspaces || []).map((w) => {
    const id = w.slug || w.id
    return {
      ...w,
      id,
      slug: id,
      createdAt: w.createdAt || new Date().toISOString(),
      logoUrl: w.logoUrl || "",
      websiteUrl: w.websiteUrl || sites[id] || "",
    }
  })
}

async function orgApi<T>(path: string, init?: RequestInit): Promise<T> {
  const slug = getActiveWorkspaceSlug()
  if (!slug) throw new Error("Select a workspace first")
  const url = new URL(path, `${window.location.origin}${import.meta.env.BASE_URL}`)
  url.searchParams.set("org", slug)
  const response = await fetch(url.toString(), {
    ...init,
    headers: {
      "content-type": "application/json",
      ...(await authHeaders()),
      ...(init?.headers || {}),
    },
  })
  if (response.status === 401) {
    clearSession()
    throw new Error("Unauthorized")
  }
  const payload = (await response.json().catch(() => null)) as T & { ok?: boolean; error?: string }
  if (!response.ok || payload?.ok === false) {
    throw new Error(payload?.error || `Request failed (${response.status})`)
  }
  return payload
}

export async function fetchWorkspaceProfile(): Promise<WorkspaceProfile> {
  const data = await orgApi<{ ok: true; profile: WorkspaceProfile }>("/api/crm/workspace-profile")
  return data.profile
}

export async function saveWorkspaceProfile(input: {
  name: string
  timezone?: string
  branding: Partial<WorkspaceBranding>
}): Promise<WorkspaceProfile> {
  const data = await orgApi<{ ok: true; profile: WorkspaceProfile }>("/api/crm/workspace-profile", {
    method: "PUT",
    body: JSON.stringify({
      name: input.name,
      timezone: input.timezone || "Asia/Kolkata",
      branding: { ...EMPTY_WORKSPACE_BRANDING, ...input.branding },
    }),
  })
  const profile = data.profile
  const next: Workspace = {
    id: profile.slug,
    name: profile.name,
    slug: profile.slug,
    timezone: profile.timezone,
    logoUrl: profile.branding.logoUrl || "",
    websiteUrl: profile.branding.website || "",
    createdAt: profile.updatedAt || new Date().toISOString(),
  }
  cache = cache.map((w) => (w.id === next.id || w.slug === next.slug ? { ...w, ...next } : w))
  if (!cache.some((w) => w.id === next.id)) cache = [...cache, next]
  setActiveWorkspaceId(next.id)
  notifyWorkspaceChange(next)
  return profile
}

let cache: Workspace[] = []

export async function refreshWorkspaces(): Promise<Workspace[]> {
  cache = await fetchWorkspaces()
  const active = getActiveWorkspaceId()
  // Never silently switch workspaces. Only seed when nothing is stored yet.
  if (!active && cache.length) {
    setActiveWorkspaceId(cache[0].id)
  }
  return cache
}

export function listWorkspaces(): Workspace[] {
  return cache.length ? cache : []
}

export function getActiveWorkspace(): Workspace {
  const list = listWorkspaces()
  const activeId = getActiveWorkspaceId()
  const found = list.find((w) => w.id === activeId)
  if (found) return found
  // Keep the chosen workspace id even before the list loads — never fall back to list[0].
  if (activeId) {
    return {
      id: activeId,
      name: activeId,
      slug: activeId,
      createdAt: new Date().toISOString(),
    }
  }
  return {
    id: "",
    name: "Workspace",
    slug: "",
    createdAt: new Date().toISOString(),
  }
}

/** Active workspace slug/id for API `org` — empty if none chosen. */
export function getActiveWorkspaceSlug(): string {
  const ws = getActiveWorkspace()
  return (ws.slug || ws.id || "").trim()
}

export async function createWorkspace(name: string): Promise<Workspace> {
  const cleaned = name.trim().replace(/\s+/g, " ")
  if (!cleaned) throw new Error("Workspace name is required")
  const response = await fetch(apiUrl("/api/crm/workspaces"), {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(await authHeaders()),
    },
    body: JSON.stringify({ name: cleaned }),
  })
  const payload = (await response.json().catch(() => null)) as {
    ok?: boolean
    workspace?: Workspace
    error?: string
  }
  if (response.status === 401) {
    clearSession()
    throw new Error("Unauthorized")
  }
  if (!response.ok || payload?.ok === false || !payload?.workspace) {
    throw new Error(payload?.error || "Could not create workspace")
  }
  const workspace: Workspace = {
    id: payload.workspace.slug || payload.workspace.id,
    name: payload.workspace.name,
    slug: payload.workspace.slug || payload.workspace.id,
    createdAt: new Date().toISOString(),
    role: payload.workspace.role,
  }
  cache = [...cache.filter((w) => w.id !== workspace.id), workspace]
  setActiveWorkspaceId(workspace.id)
  notifyWorkspaceChange(workspace)
  return workspace
}

export function switchWorkspace(id: string): Workspace {
  const list = listWorkspaces()
  const workspace = list.find((w) => w.id === id)
  if (!workspace) throw new Error("Workspace not found")
  setActiveWorkspaceId(workspace.id)
  notifyWorkspaceChange(workspace)
  return workspace
}

export function updateWorkspaceWebsite(id: string, websiteUrl: string): Workspace {
  const list = listWorkspaces()
  const index = list.findIndex((w) => w.id === id)
  if (index < 0) throw new Error("Workspace not found")
  const nextUrl = normalizeWebsiteUrl(websiteUrl)
  const sites = readWebsiteMap()
  if (nextUrl) sites[id] = nextUrl
  else delete sites[id]
  writeWebsiteMap(sites)
  const workspace: Workspace = {
    ...list[index],
    websiteUrl: nextUrl || undefined,
  }
  cache = list.map((w, i) => (i === index ? workspace : w))
  notifyWorkspaceChange(workspace)
  return workspace
}
