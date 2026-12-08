export type Workspace = {
  id: string
  name: string
  slug: string
  createdAt: string
  /** Optional customer / brand site URL for this workspace. */
  websiteUrl?: string
}

const STORAGE_KEY = "zebriyo-workspaces"
const ACTIVE_KEY = "zebriyo-active-workspace"

export const DEFAULT_WORKSPACE: Workspace = {
  id: "goodkarma",
  name: "GoodKarma",
  slug: "goodkarma",
  createdAt: "2026-01-01T00:00:00.000Z",
}

function slugify(name: string) {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40)
}

function readList(): Workspace[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return [DEFAULT_WORKSPACE]
    const parsed = JSON.parse(raw) as Workspace[]
    if (!Array.isArray(parsed) || !parsed.length) return [DEFAULT_WORKSPACE]
    const hasDefault = parsed.some((w) => w.id === DEFAULT_WORKSPACE.id)
    return hasDefault ? parsed : [DEFAULT_WORKSPACE, ...parsed]
  } catch {
    return [DEFAULT_WORKSPACE]
  }
}

function writeList(list: Workspace[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
  } catch {
    /* ignore */
  }
}

export function listWorkspaces(): Workspace[] {
  if (typeof window === "undefined") return [DEFAULT_WORKSPACE]
  return readList()
}

export function getActiveWorkspaceId(): string {
  if (typeof window === "undefined") return DEFAULT_WORKSPACE.id
  try {
    return localStorage.getItem(ACTIVE_KEY) || DEFAULT_WORKSPACE.id
  } catch {
    return DEFAULT_WORKSPACE.id
  }
}

export function setActiveWorkspaceId(id: string) {
  try {
    localStorage.setItem(ACTIVE_KEY, id)
  } catch {
    /* ignore */
  }
}

export const WORKSPACE_CHANGE_EVENT = "zebriyo-workspace-change"

export function getActiveWorkspace(): Workspace {
  const list = listWorkspaces()
  const activeId = getActiveWorkspaceId()
  return list.find((w) => w.id === activeId) || list[0] || DEFAULT_WORKSPACE
}

function notifyWorkspaceChange(workspace: Workspace) {
  if (typeof window === "undefined") return
  window.dispatchEvent(new CustomEvent(WORKSPACE_CHANGE_EVENT, { detail: workspace }))
}

export function createWorkspace(name: string): Workspace {
  const cleaned = name.trim().replace(/\s+/g, " ")
  if (!cleaned) throw new Error("Workspace name is required")

  const list = readList()
  let slug = slugify(cleaned) || `workspace-${Date.now()}`
  const base = slug
  let n = 2
  while (list.some((w) => w.slug === slug || w.id === slug)) {
    slug = `${base}-${n}`
    n += 1
  }

  const workspace: Workspace = {
    id: slug,
    name: cleaned,
    slug,
    createdAt: new Date().toISOString(),
  }
  writeList([...list, workspace])
  setActiveWorkspaceId(workspace.id)
  notifyWorkspaceChange(workspace)
  return workspace
}

export function switchWorkspace(id: string): Workspace {
  const list = readList()
  const workspace = list.find((w) => w.id === id)
  if (!workspace) throw new Error("Workspace not found")
  setActiveWorkspaceId(workspace.id)
  notifyWorkspaceChange(workspace)
  return workspace
}

/** Normalize a pasted URL (adds https:// when missing). */
export function normalizeWebsiteUrl(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return ""
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  return `https://${trimmed}`
}

export function updateWorkspaceWebsite(id: string, websiteUrl: string): Workspace {
  const list = readList()
  const index = list.findIndex((w) => w.id === id)
  if (index < 0) throw new Error("Workspace not found")
  const nextUrl = normalizeWebsiteUrl(websiteUrl)
  const workspace: Workspace = {
    ...list[index],
    websiteUrl: nextUrl || undefined,
  }
  const next = [...list]
  next[index] = workspace
  writeList(next)
  notifyWorkspaceChange(workspace)
  return workspace
}
