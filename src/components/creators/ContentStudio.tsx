import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react"
import { Link } from "react-router-dom"
import { LoaderCircle, Plus } from "lucide-react"
import { CrmPanel } from "../crm/CrmChrome"
import { cn } from "../../lib/cn"
import {
  CONTENT_TYPE_LABELS,
  createContent,
  fetchContentDetail,
  fetchContentItems,
  fetchContentOverview,
  fetchContentTemplates,
  reviseContent,
  setContentStatus,
  type ApprovalStatus,
  type ContentItem,
  type ContentTemplate,
  type ContentVersion,
} from "../../lib/content-api"
import { EMPTY_BRAND_KIT, fetchBrandKit, type BrandKit } from "../../lib/creators-api"
import { WORKSPACE_CHANGE_EVENT } from "../../lib/workspaces"

type StudioTab =
  | "workspace"
  | "create"
  | "recent"
  | "drafts"
  | "pending"
  | "ready"
  | "templates"

const TABS: Array<{ id: StudioTab; label: string }> = [
  { id: "workspace", label: "Workspace" },
  { id: "create", label: "Create new" },
  { id: "recent", label: "Recent projects" },
  { id: "drafts", label: "Drafts" },
  { id: "pending", label: "Pending approvals" },
  { id: "ready", label: "Ready to publish" },
  { id: "templates", label: "Templates" },
]

const TYPES = Object.entries(CONTENT_TYPE_LABELS)

const fieldClass =
  "mt-1 w-full rounded-xl border border-[color:var(--app-border)] bg-[var(--app-input)] px-3 py-2 text-sm text-[var(--app-ink)] outline-none placeholder:text-[color:var(--app-faint)] focus:border-[#f04420]/60"

const emptyForm = {
  title: "",
  contentType: "social_post",
  platform: "instagram",
  campaignName: "",
  assignedTo: "",
  caption: "",
  hashtags: "",
  mediaUrl: "",
  notes: "",
}

export function ContentStudio() {
  const [brand, setBrand] = useState<BrandKit>(EMPTY_BRAND_KIT)
  const [tab, setTab] = useState<StudioTab>("workspace")
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [metrics, setMetrics] = useState<Record<string, number>>({})
  const [items, setItems] = useState<ContentItem[]>([])
  const [templates, setTemplates] = useState<ContentTemplate[]>([])
  const [form, setForm] = useState({ ...emptyForm, brandName: "" })
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [versions, setVersions] = useState<ContentVersion[]>([])
  const [reviseCaption, setReviseCaption] = useState("")
  const [reviseHashtags, setReviseHashtags] = useState("")
  const [reviseNotes, setReviseNotes] = useState("")

  const refresh = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      const [overview, list, tpls, brandRes] = await Promise.all([
        fetchContentOverview(),
        fetchContentItems(),
        fetchContentTemplates(),
        fetchBrandKit().catch(() => ({ brandKit: EMPTY_BRAND_KIT })),
      ])
      setMetrics(overview.metrics || {})
      setItems(list.items || [])
      setTemplates(tpls.templates || [])
      const kit = brandRes.brandKit || EMPTY_BRAND_KIT
      setBrand(kit)
      setForm((c) => ({ ...c, brandName: c.brandName || kit.brandName || "" }))
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load Content Studio")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  useEffect(() => {
    const onWs = () => void refresh()
    window.addEventListener(WORKSPACE_CHANGE_EVENT, onWs)
    return () => window.removeEventListener(WORKSPACE_CHANGE_EVENT, onWs)
  }, [refresh])

  useEffect(() => {
    setForm((c) => ({ ...c, brandName: brand.brandName || c.brandName }))
  }, [brand.brandName])

  const filtered = useMemo(() => {
    if (tab === "drafts") return items.filter((i) => i.approvalStatus === "draft")
    if (tab === "pending") {
      return items.filter((i) => ["pending_approval", "changes_requested"].includes(String(i.approvalStatus)))
    }
    if (tab === "ready") {
      return items.filter((i) => ["approved", "ready_to_publish"].includes(String(i.approvalStatus)))
    }
    return items
  }, [items, tab])

  async function openDetail(id: string) {
    setSelectedId(id)
    setError("")
    try {
      const detail = await fetchContentDetail(id)
      setVersions(detail.versions || [])
      const latest = detail.versions[detail.versions.length - 1]
      setReviseCaption(latest?.caption || "")
      setReviseHashtags(latest?.hashtags || "")
      setReviseNotes("")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load versions")
    }
  }

  async function onCreate(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError("")
    setNotice("")
    try {
      const res = await createContent({
        ...form,
        brandName: form.brandName || brand.brandName,
        notes: form.notes || `Brand kit: ${brand.primaryColor} / ${brand.fontHeading}`,
      })
      setNotice(`Created ${res.item.title} (v1)`)
      setForm({ ...emptyForm, brandName: brand.brandName || "" })
      setTab("recent")
      await refresh()
      await openDetail(res.item.id)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Create failed")
    } finally {
      setBusy(false)
    }
  }

  async function onRevise(event: FormEvent) {
    event.preventDefault()
    if (!selectedId) return
    setBusy(true)
    setError("")
    setNotice("")
    try {
      const res = await reviseContent(selectedId, {
        caption: reviseCaption,
        hashtags: reviseHashtags,
        notes: reviseNotes || "Client feedback revision",
      })
      setNotice(res.message || "New version saved — previous versions kept")
      await refresh()
      await openDetail(selectedId)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Revise failed")
    } finally {
      setBusy(false)
    }
  }

  async function onStatus(id: string, status: ApprovalStatus) {
    setBusy(true)
    try {
      await setContentStatus(id, status)
      await refresh()
      if (selectedId === id) await openDetail(id)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Status update failed")
    } finally {
      setBusy(false)
    }
  }

  function applyTemplate(tpl: ContentTemplate) {
    setForm((c) => ({
      ...c,
      title: tpl.title,
      contentType: tpl.contentType,
      platform: tpl.platform,
      caption: tpl.caption,
      hashtags: tpl.hashtags,
      brandName: brand.brandName || c.brandName,
    }))
    setTab("create")
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={cn(
              "h-8 rounded-lg px-2.5 text-[11px] font-medium",
              tab === item.id
                ? "bg-[#f04420] text-white"
                : "border border-[color:var(--app-border)] bg-[var(--app-soft)] text-[color:var(--app-muted)]",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {error ? (
        <div className="rounded-xl border border-[#b42318]/30 bg-[#fef3f2] px-3 py-2 text-[12px] text-[#b42318]">{error}</div>
      ) : null}
      {notice ? (
        <div className="rounded-xl border border-[#2f9e6b]/40 bg-[#d8f0e4] px-3 py-2 text-[12px] font-medium">{notice}</div>
      ) : null}

      {loading ? (
        <CrmPanel tint="glass" className="min-h-[10rem]">
          <div className="flex h-40 items-center justify-center gap-2 text-[13px] text-[color:var(--app-muted)]">
            <LoaderCircle className="size-4 animate-spin" /> Loading Content Studio…
          </div>
        </CrmPanel>
      ) : null}

      {!loading && tab === "workspace" ? (
        <>
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
            {(
              [
                ["Projects", metrics.total],
                ["Drafts", metrics.drafts],
                ["Pending approvals", metrics.pendingApprovals],
                ["Approved", metrics.approved],
                ["Ready to publish", metrics.readyToPublish],
              ] as const
            ).map(([label, value]) => (
              <CrmPanel key={label} tint="glass" className="p-3">
                <p className="text-[11px] text-[color:var(--app-muted)]">{label}</p>
                <p className="mt-1 text-xl font-semibold tabular-nums">{value ?? 0}</p>
              </CrmPanel>
            ))}
          </div>
          <CrmPanel tint="dark" className="p-4">
            <h2 className="text-base font-semibold">Creative production workspace</h2>
            <p className="mt-1 text-[13px] text-[color:var(--app-muted)]">
              Pulls brand assets from{" "}
              <Link to="/creators/brand-kit" className="font-medium text-[#f04420]">Brand Kit</Link>
              , briefs from{" "}
              <Link to="/creators/campaign-planner" className="font-medium text-[#f04420]">Campaign Planner</Link>
              , then sends approved pieces to{" "}
              <Link to="/creators/publisher" className="font-medium text-[#f04420]">Publisher</Link>
              {" "}and{" "}
              <Link to="/creators/boost-pr" className="font-medium text-[#f04420]">Boost &amp; PR</Link>.
            </p>
            <p className="mt-2 text-[12px] text-[color:var(--app-muted)]">
              Brand in use: <span className="font-medium text-[var(--app-ink)]">{brand.brandName || "Not set"}</span>
              {brand.primaryColor ? ` · ${brand.primaryColor}` : ""}
              {brand.fontHeading ? ` · ${brand.fontHeading}` : ""}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={() => setTab("create")} className="h-9 rounded-xl bg-[#f04420] px-3 text-[12px] font-semibold text-white">
                Create new content
              </button>
              <button type="button" onClick={() => setTab("templates")} className="h-9 rounded-xl border border-[color:var(--app-border)] px-3 text-[12px] font-medium">
                Browse templates
              </button>
            </div>
            <div className="mt-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[color:var(--app-faint)]">Content types</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {TYPES.map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => {
                      setForm((c) => ({ ...c, contentType: value }))
                      setTab("create")
                    }}
                    className="rounded-lg bg-[var(--app-soft)] px-2.5 py-1.5 text-[11px] font-medium"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </CrmPanel>
        </>
      ) : null}

      {!loading && tab === "create" ? (
        <CrmPanel tint="dark" className="p-4">
          <h2 className="text-base font-semibold">Create new content</h2>
          <p className="mt-1 text-[12px] text-[color:var(--app-muted)]">Starts as Version 1. Later edits create Version 2+ without overwriting.</p>
          <form onSubmit={onCreate} className="mt-3 grid gap-2 sm:grid-cols-2">
            <input required value={form.title} onChange={(e) => setForm((c) => ({ ...c, title: e.target.value }))} placeholder="Content title" className={cn(fieldClass, "sm:col-span-2")} />
            <select value={form.contentType} onChange={(e) => setForm((c) => ({ ...c, contentType: e.target.value }))} className={fieldClass}>
              {TYPES.map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
            <select value={form.platform} onChange={(e) => setForm((c) => ({ ...c, platform: e.target.value }))} className={fieldClass}>
              <option value="instagram">Instagram</option>
              <option value="facebook">Facebook</option>
              <option value="youtube">YouTube</option>
              <option value="linkedin">LinkedIn</option>
              <option value="meta">Meta Ads</option>
              <option value="web">Web / blog</option>
            </select>
            <input value={form.brandName} onChange={(e) => setForm((c) => ({ ...c, brandName: e.target.value }))} placeholder="Brand" className={fieldClass} />
            <input value={form.campaignName} onChange={(e) => setForm((c) => ({ ...c, campaignName: e.target.value }))} placeholder="Campaign (from Planner)" className={fieldClass} />
            <input value={form.assignedTo} onChange={(e) => setForm((c) => ({ ...c, assignedTo: e.target.value }))} placeholder="Assigned designer / creator" className={fieldClass} />
            <input value={form.mediaUrl} onChange={(e) => setForm((c) => ({ ...c, mediaUrl: e.target.value }))} placeholder="Media file URL" className={fieldClass} />
            <textarea value={form.caption} onChange={(e) => setForm((c) => ({ ...c, caption: e.target.value }))} placeholder="Caption / body copy" rows={3} className={cn(fieldClass, "resize-y sm:col-span-2")} />
            <input value={form.hashtags} onChange={(e) => setForm((c) => ({ ...c, hashtags: e.target.value }))} placeholder="Hashtags" className={cn(fieldClass, "sm:col-span-2")} />
            <button type="submit" disabled={busy} className="inline-flex h-10 items-center justify-center gap-1 rounded-xl bg-[#f04420] text-[12px] font-semibold text-white disabled:opacity-60 sm:col-span-2">
              {busy ? <LoaderCircle className="size-3.5 animate-spin" /> : <Plus className="size-3.5" />}
              Create content (v1)
            </button>
          </form>
        </CrmPanel>
      ) : null}

      {!loading && tab === "templates" ? (
        <div className="grid gap-2 sm:grid-cols-2">
          {templates.map((tpl) => (
            <CrmPanel key={tpl.key} tint="glass" className="p-3">
              <p className="text-[13px] font-semibold">{tpl.title}</p>
              <p className="mt-1 text-[11px] text-[color:var(--app-muted)]">
                {CONTENT_TYPE_LABELS[tpl.contentType] || tpl.contentType} · {tpl.platform}
              </p>
              <p className="mt-2 line-clamp-2 text-[12px]">{tpl.caption}</p>
              <button type="button" onClick={() => applyTemplate(tpl)} className="mt-3 h-8 rounded-lg bg-[#f04420] px-3 text-[11px] font-semibold text-white">
                Use template
              </button>
            </CrmPanel>
          ))}
        </div>
      ) : null}

      {!loading && ["recent", "drafts", "pending", "ready"].includes(tab) ? (
        <div className="grid gap-3 lg:grid-cols-[1.1fr_0.9fr]">
          <CrmPanel tint="glass" className="overflow-hidden p-0">
            <ul className="divide-y divide-[color:var(--app-border)]">
              {filtered.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => void openDetail(item.id)}
                    className={cn(
                      "flex w-full flex-col gap-1 px-4 py-3 text-left hover:bg-[var(--app-hover)]",
                      selectedId === item.id && "bg-[var(--app-hover)]",
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[13px] font-semibold">{item.title}</p>
                      <span className="rounded-full bg-[var(--app-soft)] px-2 py-0.5 text-[10px] font-semibold uppercase">
                        v{item.currentVersion}
                      </span>
                    </div>
                    <p className="text-[11px] text-[color:var(--app-muted)]">
                      {CONTENT_TYPE_LABELS[item.contentType] || item.contentType}
                      {item.platform ? ` · ${item.platform}` : ""}
                      {item.campaignName ? ` · ${item.campaignName}` : ""}
                    </p>
                    <p className="text-[11px] capitalize text-[color:var(--app-muted)]">
                      {String(item.approvalStatus).replaceAll("_", " ")}
                      {item.latest?.caption ? ` · ${item.latest.caption.slice(0, 60)}` : ""}
                    </p>
                  </button>
                </li>
              ))}
              {filtered.length === 0 ? (
                <li className="px-4 py-8 text-center text-[13px] text-[color:var(--app-muted)]">No items in this view.</li>
              ) : null}
            </ul>
          </CrmPanel>

          <div className="space-y-3">
            {selectedId ? (
              <>
                <CrmPanel tint="dark" className="p-4">
                  <h3 className="text-sm font-semibold">Versions</h3>
                  <p className="mt-1 text-[11px] text-[color:var(--app-muted)]">
                    Editing never overwrites an approved design — each save adds a version.
                  </p>
                  <ul className="mt-3 max-h-48 space-y-1.5 overflow-y-auto">
                    {[...versions].reverse().map((v) => (
                      <li key={v.id} className="rounded-xl bg-[var(--app-soft)] px-3 py-2 text-[12px]">
                        <span className="font-semibold">v{v.versionNumber}</span>
                        <span className="text-[color:var(--app-muted)]"> · {v.createdAt ? new Date(v.createdAt).toLocaleString("en-IN") : ""}</span>
                        <p className="mt-1 line-clamp-2">{v.caption || "—"}</p>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <button type="button" disabled={busy} onClick={() => void onStatus(selectedId, "pending_approval")} className="h-8 rounded-lg border border-[color:var(--app-border)] px-2.5 text-[11px] font-medium">
                      Send for approval
                    </button>
                    <button type="button" disabled={busy} onClick={() => void onStatus(selectedId, "approved")} className="h-8 rounded-lg bg-[#2f9e6b] px-2.5 text-[11px] font-semibold text-white">
                      Approve
                    </button>
                    <button type="button" disabled={busy} onClick={() => void onStatus(selectedId, "ready_to_publish")} className="h-8 rounded-lg bg-[#f04420] px-2.5 text-[11px] font-semibold text-white">
                      Ready to publish
                    </button>
                    <Link to="/creators/publisher" className="inline-flex h-8 items-center rounded-lg border border-[color:var(--app-border)] px-2.5 text-[11px] font-medium">
                      Open Publisher →
                    </Link>
                  </div>
                </CrmPanel>
                <CrmPanel tint="dark" className="p-4">
                  <h3 className="text-sm font-semibold">Revise (new version)</h3>
                  <form onSubmit={onRevise} className="mt-2 space-y-2">
                    <textarea value={reviseCaption} onChange={(e) => setReviseCaption(e.target.value)} rows={3} className={cn(fieldClass, "resize-y")} placeholder="Updated caption" />
                    <input value={reviseHashtags} onChange={(e) => setReviseHashtags(e.target.value)} className={fieldClass} placeholder="Hashtags" />
                    <input value={reviseNotes} onChange={(e) => setReviseNotes(e.target.value)} className={fieldClass} placeholder="Change note e.g. client feedback" />
                    <button type="submit" disabled={busy} className="h-10 w-full rounded-xl bg-[#f04420] text-[12px] font-semibold text-white disabled:opacity-60">
                      Save as next version
                    </button>
                  </form>
                </CrmPanel>
              </>
            ) : (
              <CrmPanel tint="glass" className="p-6 text-center text-[13px] text-[color:var(--app-muted)]">
                Select a project to view versions and revise.
              </CrmPanel>
            )}
          </div>
        </div>
      ) : null}
    </div>
  )
}
