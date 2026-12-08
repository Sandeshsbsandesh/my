import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react"
import { Link } from "react-router-dom"
import { LoaderCircle, Plus } from "lucide-react"
import { CrmPanel } from "../crm/CrmChrome"
import { cn } from "../../lib/cn"
import {
  createCampaign,
  fetchCampaignDetail,
  fetchCampaignOverview,
  fetchCampaigns,
  OBJECTIVE_LABELS,
  refreshCampaignPerformance,
  updateCampaign,
  updateCampaignActivity,
  type CampaignActivity,
  type CampaignStatus,
  type MarketingCampaign,
} from "../../lib/campaign-api"
import { EMPTY_BRAND_KIT, fetchBrandKit } from "../../lib/creators-api"
import { WORKSPACE_CHANGE_EVENT } from "../../lib/workspaces"

type FilterStatus = "" | CampaignStatus

const fieldClass =
  "mt-1 w-full rounded-xl border border-[color:var(--app-border)] bg-[var(--app-input)] px-3 py-2 text-sm text-[var(--app-ink)] outline-none placeholder:text-[color:var(--app-faint)] focus:border-[#f04420]/60"

const PLATFORM_OPTIONS = ["instagram", "facebook", "youtube", "linkedin", "google", "twitter"]

function inr(n: number) {
  return `₹${Number(n || 0).toLocaleString("en-IN")}`
}

function fmtRange(start: string | null, end: string | null) {
  const fmt = (iso: string) => {
    const d = new Date(iso)
    if (Number.isNaN(+d)) return iso
    return d.toLocaleDateString(undefined, { day: "numeric", month: "short" })
  }
  if (!start && !end) return "Dates TBD"
  if (start && end) return `${fmt(start)} – ${fmt(end)}`
  return start ? `From ${fmt(start)}` : `Until ${fmt(end!)}`
}

function statusTone(status: string) {
  if (status === "active" || status === "done" || status === "in_progress") return "bg-[#d8f0e4] text-[#1c5c3a]"
  if (status === "completed") return "bg-[#e8f0fe] text-[#1a4a8a]"
  if (status === "upcoming") return "bg-[#fff0e8] text-[#b33a14]"
  if (status === "pending") return "bg-[#fff8e6] text-[#8a6a10]"
  return "bg-[var(--app-soft)] text-[color:var(--app-muted)]"
}

function objectiveLabel(raw: string) {
  return OBJECTIVE_LABELS[raw] || raw.replace(/_/g, " ")
}

export function CampaignPlanner() {
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [metrics, setMetrics] = useState<Record<string, number>>({})
  const [campaigns, setCampaigns] = useState<MarketingCampaign[]>([])
  const [filter, setFilter] = useState<FilterStatus>("")
  const [showCreate, setShowCreate] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [selected, setSelected] = useState<MarketingCampaign | null>(null)
  const [activities, setActivities] = useState<CampaignActivity[]>([])
  const [form, setForm] = useState({
    name: "",
    brandName: "",
    objective: "brand_awareness",
    platforms: ["instagram", "facebook"] as string[],
    startsOn: "",
    endsOn: "",
    budgetInr: "50000",
    targetAudience: "Age 18–35",
    assignedTeam: "Marketing Team",
  })

  const refresh = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      const [overview, list, brand] = await Promise.all([
        fetchCampaignOverview(),
        fetchCampaigns(filter ? { status: filter } : {}),
        fetchBrandKit().catch(() => ({ brandKit: EMPTY_BRAND_KIT })),
      ])
      setMetrics(overview.metrics || {})
      setCampaigns(list.campaigns || [])
      const name = brand.brandKit?.brandName || ""
      setForm((f) => ({ ...f, brandName: f.brandName || name }))
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load Campaign Planner")
    } finally {
      setLoading(false)
    }
  }, [filter])

  useEffect(() => {
    void refresh()
  }, [refresh])

  useEffect(() => {
    const onWs = () => void refresh()
    window.addEventListener(WORKSPACE_CHANGE_EVENT, onWs)
    return () => window.removeEventListener(WORKSPACE_CHANGE_EVENT, onWs)
  }, [refresh])

  useEffect(() => {
    if (!selectedId) {
      setSelected(null)
      setActivities([])
      return
    }
    let cancelled = false
    void (async () => {
      try {
        const data = await fetchCampaignDetail(selectedId)
        if (cancelled) return
        setSelected(data.campaign)
        setActivities(data.activities || [])
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load campaign")
      }
    })()
    return () => {
      cancelled = true
    }
  }, [selectedId])

  const pendingTotal = useMemo(
    () => campaigns.reduce((sum, c) => sum + (c.pendingTasks || 0), 0),
    [campaigns],
  )

  function togglePlatform(p: string) {
    setForm((f) => ({
      ...f,
      platforms: f.platforms.includes(p) ? f.platforms.filter((x) => x !== p) : [...f.platforms, p],
    }))
  }

  async function onCreate(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError("")
    try {
      const data = await createCampaign({
        ...form,
        budgetInr: Number(form.budgetInr) || 0,
      })
      setNotice(`Campaign “${data.campaign.name}” created with ${data.activities.length} activities`)
      setShowCreate(false)
      setForm((f) => ({
        ...f,
        name: "",
        startsOn: "",
        endsOn: "",
      }))
      setSelectedId(data.campaign.id)
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create campaign")
    } finally {
      setBusy(false)
    }
  }

  async function onStatus(id: string, status: CampaignStatus) {
    setBusy(true)
    setError("")
    try {
      await updateCampaign(id, { status })
      setNotice(`Status → ${status}`)
      if (selectedId === id) {
        const data = await fetchCampaignDetail(id)
        setSelected(data.campaign)
        setActivities(data.activities || [])
      }
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update status")
    } finally {
      setBusy(false)
    }
  }

  async function onActivityStatus(activityId: string, status: string) {
    setBusy(true)
    setError("")
    try {
      await updateCampaignActivity(activityId, { status })
      if (selectedId) {
        const data = await fetchCampaignDetail(selectedId)
        setSelected(data.campaign)
        setActivities(data.activities || [])
      }
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update activity")
    } finally {
      setBusy(false)
    }
  }

  async function onRefreshPerf(id: string) {
    setBusy(true)
    setError("")
    try {
      const data = await refreshCampaignPerformance(id)
      setSelected(data.campaign)
      setActivities(data.activities || [])
      setNotice("Performance refreshed from linked modules")
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Refresh failed")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-3">
      <CrmPanel tint="dark" className="p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold">Campaign Planner</h2>
            <p className="mt-1 max-w-xl text-[12px] text-[color:var(--app-muted)]">
              Central planning hub — every content item, influencer collab, scheduled post, ad, and PR activity links back to a Campaign ID.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#f04420] px-3 text-[11px] font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            New campaign
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-7">
          {(
            [
              ["Total", metrics.total],
              ["Active", metrics.active],
              ["Upcoming", metrics.upcoming],
              ["Completed", metrics.completed],
              ["Budgets", inr(metrics.budgets || 0)],
              ["Pending tasks", metrics.pendingTasks ?? pendingTotal],
              ["Reach", (metrics.reach || 0).toLocaleString()],
            ] as const
          ).map(([label, value]) => (
            <div key={label} className="rounded-xl border border-[color:var(--app-border)] bg-[var(--app-soft)] px-3 py-2">
              <p className="text-[10px] uppercase tracking-[0.12em] text-[color:var(--app-faint)]">{label}</p>
              <p className="mt-0.5 text-lg font-semibold tabular-nums">{value ?? 0}</p>
            </div>
          ))}
        </div>

        <p className="mt-3 text-[11px] text-[color:var(--app-muted)]">
          Performance: engagement {(metrics.engagement || 0).toLocaleString()} · conversions{" "}
          {(metrics.conversions || 0).toLocaleString()} · spend {inr(metrics.spend || 0)}. Connects{" "}
          <Link to="/creators/content-studio" className="font-medium text-[#f04420]">
            Content
          </Link>
          ,{" "}
          <Link to="/creators/influencer-hub" className="font-medium text-[#f04420]">
            Influencers
          </Link>
          ,{" "}
          <Link to="/creators/publisher" className="font-medium text-[#f04420]">
            Publisher
          </Link>
          ,{" "}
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
          <h3 className="text-sm font-semibold">Create campaign</h3>
          <form onSubmit={onCreate} className="mt-3 grid gap-2 sm:grid-cols-2">
            <label className="text-[11px] font-medium sm:col-span-2">
              Campaign name
              <input
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className={fieldClass}
                placeholder="Summer Sale 2027"
                required
              />
            </label>
            <label className="text-[11px] font-medium">
              Brand
              <input
                value={form.brandName}
                onChange={(e) => setForm((f) => ({ ...f, brandName: e.target.value }))}
                className={fieldClass}
                placeholder="ABC Fashion"
              />
            </label>
            <label className="text-[11px] font-medium">
              Objective
              <select
                value={form.objective}
                onChange={(e) => setForm((f) => ({ ...f, objective: e.target.value }))}
                className={fieldClass}
              >
                {Object.entries(OBJECTIVE_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <div className="sm:col-span-2">
              <p className="text-[11px] font-medium">Platforms</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {PLATFORM_OPTIONS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => togglePlatform(p)}
                    className={cn(
                      "h-8 rounded-lg px-2.5 text-[11px] font-medium capitalize",
                      form.platforms.includes(p)
                        ? "bg-[#f04420] text-white"
                        : "border border-[color:var(--app-border)]",
                    )}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
            <label className="text-[11px] font-medium">
              Start date
              <input
                type="date"
                value={form.startsOn}
                onChange={(e) => setForm((f) => ({ ...f, startsOn: e.target.value }))}
                className={fieldClass}
              />
            </label>
            <label className="text-[11px] font-medium">
              End date
              <input
                type="date"
                value={form.endsOn}
                onChange={(e) => setForm((f) => ({ ...f, endsOn: e.target.value }))}
                className={fieldClass}
              />
            </label>
            <label className="text-[11px] font-medium">
              Budget (₹)
              <input
                value={form.budgetInr}
                onChange={(e) => setForm((f) => ({ ...f, budgetInr: e.target.value }))}
                className={fieldClass}
              />
            </label>
            <label className="text-[11px] font-medium">
              Assigned team
              <input
                value={form.assignedTeam}
                onChange={(e) => setForm((f) => ({ ...f, assignedTeam: e.target.value }))}
                className={fieldClass}
              />
            </label>
            <label className="text-[11px] font-medium sm:col-span-2">
              Target audience
              <input
                value={form.targetAudience}
                onChange={(e) => setForm((f) => ({ ...f, targetAudience: e.target.value }))}
                className={fieldClass}
              />
            </label>
            <div className="flex gap-2 sm:col-span-2">
              <button
                type="submit"
                disabled={busy}
                className="h-10 rounded-xl bg-[#f04420] px-4 text-[12px] font-semibold text-white disabled:opacity-60"
              >
                Create &amp; generate activities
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

      <div className="flex flex-wrap gap-1.5">
        {(
          [
            ["", "All"],
            ["active", "Active"],
            ["upcoming", "Upcoming"],
            ["completed", "Completed"],
            ["draft", "Draft"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id || "all"}
            type="button"
            onClick={() => setFilter(id)}
            className={cn(
              "h-8 rounded-lg px-2.5 text-[11px] font-medium",
              filter === id ? "bg-[#f04420] text-white" : "border border-[color:var(--app-border)]",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center gap-2 px-1 py-8 text-[12px] text-[color:var(--app-muted)]">
          <LoaderCircle className="h-4 w-4 animate-spin" />
          Loading campaigns…
        </div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-[1fr_1.1fr]">
          <CrmPanel tint="glass" className="overflow-hidden p-0">
            {campaigns.length === 0 ? (
              <p className="px-4 py-8 text-center text-[12px] text-[color:var(--app-muted)]">
                No campaigns yet. Create one to coordinate content, influencers, publishing, and ads.
              </p>
            ) : (
              <ul className="divide-y divide-[color:var(--app-border)]">
                {campaigns.map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(c.id)}
                      className={cn(
                        "w-full px-4 py-3 text-left hover:bg-[var(--app-soft)]",
                        selectedId === c.id && "bg-[var(--app-soft)]",
                      )}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[13px] font-semibold">{c.name}</p>
                        <span className={cn("rounded-md px-1.5 py-0.5 text-[10px] font-medium capitalize", statusTone(c.status))}>
                          {c.status}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-[color:var(--app-muted)]">
                        {c.brandName || "—"} · {fmtRange(c.startsOn, c.endsOn)} · {inr(c.budgetInr)}
                      </p>
                      <p className="mt-1 text-[10px] text-[color:var(--app-faint)]">
                        {c.pendingTasks || 0} pending · content {c.links?.contentItems ?? 0} · influencers{" "}
                        {c.links?.collaborations ?? 0} · posts {c.links?.scheduledPosts ?? 0} · ads {c.links?.ads ?? 0}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </CrmPanel>

          {selected ? (
            <div className="space-y-3">
              <CrmPanel tint="dark" className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold">{selected.name}</h3>
                      <span className={cn("rounded-md px-1.5 py-0.5 text-[10px] font-medium capitalize", statusTone(selected.status))}>
                        {selected.status}
                      </span>
                    </div>
                    <p className="mt-1 text-[12px] text-[color:var(--app-muted)]">
                      {selected.brandName || "—"} · {fmtRange(selected.startsOn, selected.endsOn)}
                    </p>
                    <p className="mt-1 text-[11px] text-[color:var(--app-faint)]">
                      ID {selected.id.slice(0, 8)}… · {objectiveLabel(selected.objective)} ·{" "}
                      {selected.platforms.join(", ") || "no platforms"} · {selected.assignedTeam || "unassigned"}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {selected.status !== "active" ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void onStatus(selected.id, "active")}
                        className="h-7 rounded-lg bg-[#f04420] px-2 text-[10px] font-semibold text-white"
                      >
                        Activate
                      </button>
                    ) : null}
                    {selected.status !== "completed" ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void onStatus(selected.id, "completed")}
                        className="h-7 rounded-lg border border-[color:var(--app-border)] px-2 text-[10px] font-medium"
                      >
                        Complete
                      </button>
                    ) : null}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void onRefreshPerf(selected.id)}
                      className="h-7 rounded-lg border border-[color:var(--app-border)] px-2 text-[10px] font-medium"
                    >
                      Refresh perf
                    </button>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <div className="rounded-xl bg-[var(--app-soft)] px-3 py-2">
                    <p className="text-[10px] text-[color:var(--app-faint)]">Budget</p>
                    <p className="text-[13px] font-semibold">{inr(selected.budgetInr)}</p>
                  </div>
                  <div className="rounded-xl bg-[var(--app-soft)] px-3 py-2">
                    <p className="text-[10px] text-[color:var(--app-faint)]">Reach</p>
                    <p className="text-[13px] font-semibold">{selected.reach.toLocaleString()}</p>
                  </div>
                  <div className="rounded-xl bg-[var(--app-soft)] px-3 py-2">
                    <p className="text-[10px] text-[color:var(--app-faint)]">Engagement</p>
                    <p className="text-[13px] font-semibold">{selected.engagement.toLocaleString()}</p>
                  </div>
                  <div className="rounded-xl bg-[var(--app-soft)] px-3 py-2">
                    <p className="text-[10px] text-[color:var(--app-faint)]">Conversions</p>
                    <p className="text-[13px] font-semibold">{selected.conversions.toLocaleString()}</p>
                  </div>
                </div>

                <p className="mt-3 text-[11px] text-[color:var(--app-muted)]">
                  Audience: {selected.targetAudience || "—"} · Spend {inr(selected.spendInr)} · Linked content{" "}
                  {selected.links?.contentItems ?? 0}, influencers {selected.links?.collaborations ?? 0}, posts{" "}
                  {selected.links?.scheduledPosts ?? 0}, ads {selected.links?.ads ?? 0}, PR{" "}
                  {selected.links?.prReleases ?? 0}
                </p>
              </CrmPanel>

              <CrmPanel tint="glass" className="overflow-hidden p-0">
                <div className="border-b border-[color:var(--app-border)] px-4 py-3">
                  <h4 className="text-sm font-semibold">Associated activities</h4>
                  <p className="text-[11px] text-[color:var(--app-muted)]">
                    Auto-created with the campaign — open each module to execute.
                  </p>
                </div>
                <ol className="divide-y divide-[color:var(--app-border)]">
                  {activities.map((a, idx) => (
                    <li key={a.id} className="px-4 py-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="text-[13px] font-medium">
                            <span className="mr-1.5 text-[color:var(--app-faint)]">{idx + 1}.</span>
                            {a.title}
                          </p>
                          <p className="mt-0.5 text-[12px] text-[color:var(--app-muted)]">{a.detail}</p>
                          <span
                            className={cn(
                              "mt-1.5 inline-block rounded-md px-1.5 py-0.5 text-[10px] font-medium capitalize",
                              statusTone(a.status),
                            )}
                          >
                            {String(a.status).replace(/_/g, " ")}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {a.modulePath ? (
                            <Link
                              to={a.modulePath}
                              className="inline-flex h-7 items-center rounded-lg border border-[color:var(--app-border)] px-2 text-[10px] font-medium"
                            >
                              Open
                            </Link>
                          ) : null}
                          {a.status !== "done" ? (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                void onActivityStatus(
                                  a.id,
                                  a.status === "pending" ? "in_progress" : "done",
                                )
                              }
                              className="h-7 rounded-lg bg-[#f04420] px-2 text-[10px] font-semibold text-white"
                            >
                              {a.status === "pending" ? "Start" : "Done"}
                            </button>
                          ) : null}
                        </div>
                      </div>
                    </li>
                  ))}
                </ol>
              </CrmPanel>
            </div>
          ) : (
            <CrmPanel tint="dark" className="flex min-h-[200px] items-center justify-center p-6">
              <p className="text-center text-[12px] text-[color:var(--app-muted)]">
                Select a campaign to see strategy, production, influencers, publishing, paid, and reporting.
              </p>
            </CrmPanel>
          )}
        </div>
      )}
    </div>
  )
}
