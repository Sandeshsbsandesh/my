import { authHeaders, clearSession, getStoredToken } from "./auth-client"

export type Workspace = {
  id: string
  name: string
  slug: string
  createdAt: string
  role?: string
  /** Optional customer / brand site URL for this workspace. */
  websiteUrl?: string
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
  return (payload.workspaces || []).map((w) => ({
    ...w,
    id: w.slug || w.id,
    slug: w.slug || w.id,
    createdAt: w.createdAt || new Date().toISOString(),
    websiteUrl: sites[w.slug || w.id],
  }))
}

let cache: Workspace[] = []

export async function refreshWorkspaces(): Promise<Workspace[]> {
  cache = await fetchWorkspaces()
  const active = getActiveWorkspaceId()
  if (cache.length && !cache.some((w) => w.id === active)) {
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
  return list.find((w) => w.id === activeId) || list[0] || {
    id: "",
    name: "Workspace",
    slug: "",
    createdAt: new Date().toISOString(),
  }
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
