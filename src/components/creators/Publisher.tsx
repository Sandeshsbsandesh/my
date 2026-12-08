import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react"
import { Link } from "react-router-dom"
import { ChevronLeft, ChevronRight, LoaderCircle, Plus } from "lucide-react"
import { CrmPanel } from "../crm/CrmChrome"
import { cn } from "../../lib/cn"
import {
  createPublishPost,
  enqueueFromContent,
  fetchPublishCalendar,
  fetchPublisherOverview,
  fetchPublishQueue,
  publishPostNow,
  PUBLISH_PLATFORMS,
  PUBLISH_STATUS_LABELS,
  setPublishPostStatus,
  type PublishPost,
  type PublishStatus,
} from "../../lib/publisher-api"
import { fetchContentItems, type ContentItem } from "../../lib/content-api"
import { WORKSPACE_CHANGE_EVENT } from "../../lib/workspaces"

type ViewMode = "calendar" | "queue"
type CalMode = "month" | "week"

const fieldClass =
  "mt-1 w-full rounded-xl border border-[color:var(--app-border)] bg-[var(--app-input)] px-3 py-2 text-sm text-[var(--app-ink)] outline-none placeholder:text-[color:var(--app-faint)] focus:border-[#f04420]/60"

const PLATFORM_DOT: Record<string, string> = {
  instagram: "#e1306c",
  facebook: "#1877f2",
  youtube: "#ff0000",
  linkedin: "#0a66c2",
  twitter: "#1d9bf0",
  tiktok: "#111111",
}

const STATUS_FILTERS: Array<{ id: "" | PublishStatus; label: string }> = [
  { id: "", label: "All" },
  { id: "draft", label: "Draft" },
  { id: "pending_approval", label: "Pending Approval" },
  { id: "approved", label: "Approved" },
  { id: "scheduled", label: "Scheduled" },
  { id: "publishing", label: "Publishing" },
  { id: "published", label: "Published" },
  { id: "failed", label: "Failed" },
]

function startOfWeek(d: Date) {
  const x = new Date(d)
  const day = (x.getDay() + 6) % 7
  x.setDate(x.getDate() - day)
  x.setHours(0, 0, 0, 0)
  return x
}

function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1)
}

function addDays(d: Date, n: number) {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}

function dayKey(d: Date | string) {
  const x = typeof d === "string" ? new Date(d) : d
  if (Number.isNaN(+x)) return ""
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`
}

function fmtWhen(iso: string | null) {
  if (!iso) return "—"
  const d = new Date(iso)
  if (Number.isNaN(+d)) return iso
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

function statusTone(status: string) {
  if (status === "published") return "bg-[#d8f0e4] text-[#1c5c3a]"
  if (status === "failed") return "bg-[#fde8e4] text-[#9b2c1f]"
  if (status === "scheduled" || status === "publishing") return "bg-[#fff0e8] text-[#b33a14]"
  if (status === "approved") return "bg-[#e8f0fe] text-[#1a4a8a]"
  if (status === "pending_approval") return "bg-[#fff8e6] text-[#8a6a10]"
  return "bg-[var(--app-soft)] text-[color:var(--app-muted)]"
}

export function Publisher() {
  const [view, setView] = useState<ViewMode>("calendar")
  const [calMode, setCalMode] = useState<CalMode>("month")
  const [anchor, setAnchor] = useState(() => startOfMonth(new Date()))
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [metrics, setMetrics] = useState<Record<string, number>>({})
  const [posts, setPosts] = useState<PublishPost[]>([])
  const [calendarPosts, setCalendarPosts] = useState<PublishPost[]>([])
  const [readyContent, setReadyContent] = useState<ContentItem[]>([])
  const [statusFilter, setStatusFilter] = useState<"" | PublishStatus>("")
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState({
    title: "",
    caption: "",
    hashtags: "",
    platform: "instagram",
    scheduledAt: "",
    status: "draft" as PublishStatus,
    campaignName: "",
  })

  const range = useMemo(() => {
    if (calMode === "week") {
      const from = startOfWeek(anchor)
      const to = addDays(from, 7)
      to.setMilliseconds(-1)
      return { from, to, days: Array.from({ length: 7 }, (_, i) => addDays(from, i)) }
    }
    const monthStart = startOfMonth(anchor)
    const gridStart = startOfWeek(monthStart)
    const days = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i))
    const to = addDays(days[41], 1)
    to.setMilliseconds(-1)
    return { from: gridStart, to, days }
  }, [anchor, calMode])

  const refresh = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      const [overview, queue, cal, content] = await Promise.all([
        fetchPublisherOverview(),
        fetchPublishQueue(statusFilter ? { status: statusFilter } : {}),
        fetchPublishCalendar(range.from.toISOString(), range.to.toISOString()),
        fetchContentItems(),
      ])
      setMetrics(overview.metrics || {})
      setPosts(queue.posts || [])
      setCalendarPosts(cal.posts || [])
      setReadyContent(
        (content.items || []).filter((i) =>
          ["approved", "ready_to_publish"].includes(String(i.approvalStatus)),
        ),
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load Publisher")
    } finally {
      setLoading(false)
    }
  }, [range.from, range.to, statusFilter])

  useEffect(() => {
    void refresh()
  }, [refresh])

  useEffect(() => {
    const onWs = () => void refresh()
    window.addEventListener(WORKSPACE_CHANGE_EVENT, onWs)
    return () => window.removeEventListener(WORKSPACE_CHANGE_EVENT, onWs)
  }, [refresh])

  const byDay = useMemo(() => {
    const map = new Map<string, PublishPost[]>()
    for (const post of calendarPosts) {
      if (!post.scheduledAt) continue
      const key = dayKey(post.scheduledAt)
      const list = map.get(key) || []
      list.push(post)
      map.set(key, list)
    }
    return map
  }, [calendarPosts])

  async function onCreate(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError("")
    try {
      await createPublishPost({
        title: form.title,
        caption: form.caption,
        hashtags: form.hashtags,
        platform: form.platform,
        campaignName: form.campaignName,
        scheduledAt: form.scheduledAt ? new Date(form.scheduledAt).toISOString() : null,
        status: form.scheduledAt ? "scheduled" : form.status,
      })
      setNotice("Post added to publishing queue")
      setShowCreate(false)
      setForm({
        title: "",
        caption: "",
        hashtags: "",
        platform: "instagram",
        scheduledAt: "",
        status: "draft",
        campaignName: "",
      })
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create post")
    } finally {
      setBusy(false)
    }
  }

  async function onStatus(id: string, status: PublishStatus, extra: Record<string, unknown> = {}) {
    setBusy(true)
    setError("")
    try {
      await setPublishPostStatus(id, status, extra)
      setNotice(`Status → ${PUBLISH_STATUS_LABELS[status] || status}`)
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update status")
    } finally {
      setBusy(false)
    }
  }

  async function onPublish(id: string) {
    setBusy(true)
    setError("")
    try {
      const res = await publishPostNow(id)
      setNotice(res.message || "Published")
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Publish failed")
    } finally {
      setBusy(false)
    }
  }

  async function queueReady(item: ContentItem) {
    setBusy(true)
    setError("")
    try {
      await enqueueFromContent(item.id, {
        platform: item.platform || "instagram",
        status: "approved",
      })
      setNotice(`Queued “${item.title}” from Content Studio`)
      setView("queue")
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not queue content")
    } finally {
      setBusy(false)
    }
  }

  const label =
    calMode === "week"
      ? `${range.days[0].toLocaleDateString(undefined, { month: "short", day: "numeric" })} – ${range.days[6].toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}`
      : anchor.toLocaleDateString(undefined, { month: "long", year: "numeric" })

  return (
    <div className="space-y-3">
      <CrmPanel tint="dark" className="p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold">Publisher</h2>
            <p className="mt-1 max-w-xl text-[12px] text-[color:var(--app-muted)]">
              Social media control centre — schedule across platforms, manage the publishing queue, and push approved creatives live.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setView("calendar")}
              className={cn(
                "h-8 rounded-lg px-3 text-[11px] font-semibold",
                view === "calendar" ? "bg-[#f04420] text-white" : "border border-[color:var(--app-border)]",
              )}
            >
              Calendar
            </button>
            <button
              type="button"
              onClick={() => setView("queue")}
              className={cn(
                "h-8 rounded-lg px-3 text-[11px] font-semibold",
                view === "queue" ? "bg-[#f04420] text-white" : "border border-[color:var(--app-border)]",
              )}
            >
              Publishing queue
            </button>
            <button
              type="button"
              onClick={() => setShowCreate((v) => !v)}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[color:var(--app-border)] px-2.5 text-[11px] font-medium"
            >
              <Plus className="h-3.5 w-3.5" />
              New post
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
          {(
            [
              ["Draft", metrics.drafts],
              ["Pending", metrics.pendingApproval],
              ["Approved", metrics.approved],
              ["Scheduled", metrics.scheduled],
              ["Publishing", metrics.publishing],
              ["Published", metrics.published],
              ["Failed", metrics.failed],
            ] as const
          ).map(([labelText, value]) => (
            <div key={labelText} className="rounded-xl border border-[color:var(--app-border)] bg-[var(--app-soft)] px-3 py-2">
              <p className="text-[10px] uppercase tracking-[0.12em] text-[color:var(--app-faint)]">{labelText}</p>
              <p className="mt-0.5 text-lg font-semibold tabular-nums">{value ?? 0}</p>
            </div>
          ))}
        </div>

        <p className="mt-3 text-[11px] text-[color:var(--app-muted)]">
          Pull creatives from{" "}
          <Link to="/creators/content-studio" className="font-medium text-[#f04420]">
            Content Studio
          </Link>
          . After publish, reuse in{" "}
          <Link to="/creators/boost-pr" className="font-medium text-[#f04420]">
            Boost &amp; PR
          </Link>
          .
        </p>
      </CrmPanel>

      {notice ? (
        <div className="rounded-xl border border-[#2f9e6b]/40 bg-[#d8f0e4] px-3 py-2 text-[12px] font-medium text-[#1c1f2a]">
          {notice}
        </div>
      ) : null}
      {error ? (
        <div className="rounded-xl border border-[#e8a39a] bg-[#fde8e4] px-3 py-2 text-[12px] text-[#9b2c1f]">
          {error}
        </div>
      ) : null}

      {showCreate ? (
        <CrmPanel tint="dark" className="p-4">
          <h3 className="text-sm font-semibold">Schedule / queue a post</h3>
          <form onSubmit={onCreate} className="mt-3 grid gap-2 sm:grid-cols-2">
            <label className="text-[11px] font-medium sm:col-span-2">
              Title
              <input
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                className={fieldClass}
                required
              />
            </label>
            <label className="text-[11px] font-medium sm:col-span-2">
              Caption
              <textarea
                value={form.caption}
                onChange={(e) => setForm((f) => ({ ...f, caption: e.target.value }))}
                rows={3}
                className={cn(fieldClass, "resize-y")}
              />
            </label>
            <label className="text-[11px] font-medium">
              Hashtags
              <input
                value={form.hashtags}
                onChange={(e) => setForm((f) => ({ ...f, hashtags: e.target.value }))}
                className={fieldClass}
                placeholder="#brand #launch"
              />
            </label>
            <label className="text-[11px] font-medium">
              Campaign
              <input
                value={form.campaignName}
                onChange={(e) => setForm((f) => ({ ...f, campaignName: e.target.value }))}
                className={fieldClass}
              />
            </label>
            <label className="text-[11px] font-medium">
              Platform
              <select
                value={form.platform}
                onChange={(e) => setForm((f) => ({ ...f, platform: e.target.value }))}
                className={fieldClass}
              >
                {PUBLISH_PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-[11px] font-medium">
              Schedule
              <input
                type="datetime-local"
                value={form.scheduledAt}
                onChange={(e) => setForm((f) => ({ ...f, scheduledAt: e.target.value }))}
                className={fieldClass}
              />
            </label>
            <div className="flex gap-2 sm:col-span-2">
              <button
                type="submit"
                disabled={busy}
                className="h-10 rounded-xl bg-[#f04420] px-4 text-[12px] font-semibold text-white disabled:opacity-60"
              >
                {form.scheduledAt ? "Schedule" : "Add to queue"}
              </button>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="h-10 rounded-xl border border-[color:var(--app-border)] px-4 text-[12px] font-medium"
              >
                Cancel
              </button>
            </div>
          </form>
        </CrmPanel>
      ) : null}

      {readyContent.length > 0 ? (
        <CrmPanel tint="glass" className="p-4">
          <h3 className="text-sm font-semibold">Ready from Content Studio</h3>
          <ul className="mt-2 divide-y divide-[color:var(--app-border)]">
            {readyContent.slice(0, 5).map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <div>
                  <p className="text-[13px] font-medium">{item.title}</p>
                  <p className="text-[11px] text-[color:var(--app-muted)]">
                    {item.platform || "—"} · v{item.currentVersion} · {item.approvalStatus}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void queueReady(item)}
                  className="h-8 rounded-lg border border-[color:var(--app-border)] px-2.5 text-[11px] font-medium"
                >
                  Add to queue
                </button>
              </li>
            ))}
          </ul>
        </CrmPanel>
      ) : null}

      {loading ? (
        <div className="flex items-center gap-2 px-1 py-8 text-[12px] text-[color:var(--app-muted)]">
          <LoaderCircle className="h-4 w-4 animate-spin" />
          Loading publisher…
        </div>
      ) : view === "calendar" ? (
        <CrmPanel tint="dark" className="overflow-hidden p-0">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[color:var(--app-border)] px-4 py-3">
            <div className="flex items-center gap-1">
              <button
                type="button"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[color:var(--app-border)]"
                onClick={() =>
                  setAnchor((a) =>
                    calMode === "week" ? addDays(a, -7) : new Date(a.getFullYear(), a.getMonth() - 1, 1),
                  )
                }
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[color:var(--app-border)]"
                onClick={() =>
                  setAnchor((a) =>
                    calMode === "week" ? addDays(a, 7) : new Date(a.getFullYear(), a.getMonth() + 1, 1),
                  )
                }
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <p className="ml-2 text-sm font-semibold">{label}</p>
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setCalMode("month")
                  setAnchor(startOfMonth(new Date()))
                }}
                className={cn(
                  "h-8 rounded-lg px-2.5 text-[11px] font-medium",
                  calMode === "month" ? "bg-[var(--app-soft)]" : "border border-[color:var(--app-border)]",
                )}
              >
                Month
              </button>
              <button
                type="button"
                onClick={() => {
                  setCalMode("week")
                  setAnchor(startOfWeek(new Date()))
                }}
                className={cn(
                  "h-8 rounded-lg px-2.5 text-[11px] font-medium",
                  calMode === "week" ? "bg-[var(--app-soft)]" : "border border-[color:var(--app-border)]",
                )}
              >
                Week
              </button>
              <button
                type="button"
                onClick={() => setAnchor(calMode === "week" ? startOfWeek(new Date()) : startOfMonth(new Date()))}
                className="h-8 rounded-lg border border-[color:var(--app-border)] px-2.5 text-[11px] font-medium"
              >
                Today
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 border-b border-[color:var(--app-border)] bg-[var(--app-soft)] text-center text-[10px] font-medium uppercase tracking-[0.1em] text-[color:var(--app-faint)]">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
              <div key={d} className="px-1 py-2">
                {d}
              </div>
            ))}
          </div>

          <div className={cn("grid grid-cols-7", calMode === "week" ? "min-h-[220px]" : "")}>
            {(calMode === "week" ? range.days : range.days).map((day) => {
              const key = dayKey(day)
              const items = byDay.get(key) || []
              const inMonth = day.getMonth() === anchor.getMonth()
              const isToday = key === dayKey(new Date())
              return (
                <div
                  key={key}
                  className={cn(
                    "min-h-[88px] border-b border-r border-[color:var(--app-border)] p-1.5",
                    calMode === "month" && !inMonth && "opacity-40",
                    isToday && "bg-[#fff5f1]",
                  )}
                >
                  <p className={cn("text-[11px] font-medium tabular-nums", isToday && "text-[#f04420]")}>
                    {day.getDate()}
                  </p>
                  <ul className="mt-1 space-y-1">
                    {items.slice(0, calMode === "week" ? 8 : 3).map((post) => (
                      <li
                        key={post.id}
                        className="truncate rounded-md px-1.5 py-0.5 text-[10px] font-medium text-white"
                        style={{ background: PLATFORM_DOT[post.platform] || "#666" }}
                        title={`${post.title} · ${post.platform} · ${PUBLISH_STATUS_LABELS[post.status] || post.status}`}
                      >
                        {post.title}
                      </li>
                    ))}
                    {items.length > (calMode === "week" ? 8 : 3) ? (
                      <li className="text-[10px] text-[color:var(--app-faint)]">+{items.length - (calMode === "week" ? 8 : 3)} more</li>
                    ) : null}
                  </ul>
                </div>
              )
            })}
          </div>

          <div className="flex flex-wrap gap-3 border-t border-[color:var(--app-border)] px-4 py-2.5 text-[10px] text-[color:var(--app-muted)]">
            {Object.entries(PLATFORM_DOT).map(([name, color]) => (
              <span key={name} className="inline-flex items-center gap-1.5 capitalize">
                <span className="h-2 w-2 rounded-full" style={{ background: color }} />
                {name}
              </span>
            ))}
          </div>
        </CrmPanel>
      ) : (
        <CrmPanel tint="glass" className="overflow-hidden p-0">
          <div className="flex flex-wrap gap-1.5 border-b border-[color:var(--app-border)] px-4 py-3">
            {STATUS_FILTERS.map((f) => (
              <button
                key={f.id || "all"}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={cn(
                  "h-7 rounded-lg px-2.5 text-[11px] font-medium",
                  statusFilter === f.id
                    ? "bg-[#f04420] text-white"
                    : "border border-[color:var(--app-border)] bg-[var(--app-soft)]",
                )}
              >
                {f.label}
              </button>
            ))}
          </div>

          {posts.length === 0 ? (
            <p className="px-4 py-8 text-center text-[12px] text-[color:var(--app-muted)]">
              No posts in this queue. Schedule from the calendar or pull from Content Studio.
            </p>
          ) : (
            <ul className="divide-y divide-[color:var(--app-border)]">
              {posts.map((post) => (
                <li key={post.id} className="px-4 py-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[13px] font-semibold">{post.title}</p>
                        <span className={cn("rounded-md px-1.5 py-0.5 text-[10px] font-medium", statusTone(post.status))}>
                          {PUBLISH_STATUS_LABELS[post.status] || post.status}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-[12px] text-[color:var(--app-muted)]">
                        {post.caption || "No caption"}
                      </p>
                      <p className="mt-1 text-[11px] text-[color:var(--app-faint)]">
                        <span className="capitalize">{post.platform}</span>
                        {" · "}
                        {post.scheduledAt ? `Scheduled ${fmtWhen(post.scheduledAt)}` : "Unscheduled"}
                        {post.publishedAt ? ` · Published ${fmtWhen(post.publishedAt)}` : ""}
                        {post.externalPostId ? ` · ${post.externalPostId}` : ""}
                        {post.failReason ? ` · ${post.failReason}` : ""}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {post.status === "draft" ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void onStatus(post.id, "pending_approval")}
                          className="h-7 rounded-lg border border-[color:var(--app-border)] px-2 text-[10px] font-medium"
                        >
                          Submit
                        </button>
                      ) : null}
                      {post.status === "pending_approval" ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void onStatus(post.id, "approved")}
                          className="h-7 rounded-lg border border-[color:var(--app-border)] px-2 text-[10px] font-medium"
                        >
                          Approve
                        </button>
                      ) : null}
                      {["approved", "draft", "pending_approval", "failed"].includes(post.status) ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            const when = window.prompt(
                              "Schedule at (local datetime, e.g. 2026-03-15T10:00)",
                              post.scheduledAt?.slice(0, 16) || new Date().toISOString().slice(0, 16),
                            )
                            if (!when) return
                            void onStatus(post.id, "scheduled", {
                              scheduledAt: new Date(when).toISOString(),
                            })
                          }}
                          className="h-7 rounded-lg border border-[color:var(--app-border)] px-2 text-[10px] font-medium"
                        >
                          Schedule
                        </button>
                      ) : null}
                      {["approved", "scheduled", "failed"].includes(post.status) ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void onPublish(post.id)}
                          className="h-7 rounded-lg bg-[#f04420] px-2 text-[10px] font-semibold text-white"
                        >
                          Publish now
                        </button>
                      ) : null}
                      {post.status === "publishing" ? (
                        <>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void onStatus(post.id, "published")}
                            className="h-7 rounded-lg bg-[#2f9e6b] px-2 text-[10px] font-semibold text-white"
                          >
                            Mark published
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void onStatus(post.id, "failed", { failReason: "Manual fail" })}
                            className="h-7 rounded-lg border border-[color:var(--app-border)] px-2 text-[10px] font-medium"
                          >
                            Mark failed
                          </button>
                        </>
                      ) : null}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CrmPanel>
      )}
    </div>
  )
}
