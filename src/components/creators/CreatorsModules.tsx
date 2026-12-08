import { useCallback, useEffect, useState, type FormEvent } from "react"
import { Link } from "react-router-dom"
import { Check, LoaderCircle } from "lucide-react"
import { CrmPanel } from "../crm/CrmChrome"
import { cn } from "../../lib/cn"
import {
  decideCreatorsApproval,
  EMPTY_BRAND_KIT,
  fetchCreatorsApprovals,
  fetchCreatorsOverview,
  saveBrandKit,
  type BrandKit,
  type CreatorsAnalytics,
  type CreatorsApproval,
  type CreatorsUsage,
} from "../../lib/creators-api"
import { WORKSPACE_CHANGE_EVENT } from "../../lib/workspaces"
import type { CreatorsModuleId } from "../../data/creators"
import { InfluencerHub } from "./InfluencerHub"
import { ContentStudio } from "./ContentStudio"
import { Publisher } from "./Publisher"
import { BoostPr } from "./BoostPr"
import { CampaignPlanner } from "./CampaignPlanner"
import { DesignPrint } from "./DesignPrint"

const fieldClass =
  "mt-1 w-full rounded-xl border border-[color:var(--app-border)] bg-[var(--app-input)] px-3 py-2 text-sm text-[var(--app-ink)] outline-none placeholder:text-[color:var(--app-faint)] focus:border-[#f04420]/60"

function Meter({ label, used, total }: { label: string; used: number; total: number }) {
  const pct = Math.min(100, Math.round((used / Math.max(total, 1)) * 100))
  return (
    <div className="rounded-xl border border-[color:var(--app-border)] bg-[var(--app-soft)] px-3 py-2.5">
      <div className="flex justify-between text-[12px]">
        <span className="font-medium">{label}</span>
        <span className="tabular-nums text-[color:var(--app-muted)]">
          {used}/{total}
        </span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--app-soft-2)]">
        <div className="h-full rounded-full bg-[#f04420]" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

function useCreatorsOverview() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [brandKit, setBrandKit] = useState<BrandKit>(EMPTY_BRAND_KIT)
  const [usage, setUsage] = useState<CreatorsUsage | null>(null)
  const [analytics, setAnalytics] = useState<CreatorsAnalytics>({})

  const refresh = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      const data = await fetchCreatorsOverview()
      setBrandKit(data.brandKit || EMPTY_BRAND_KIT)
      setUsage(data.usage || null)
      setAnalytics(data.analytics || {})
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load workspace")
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

  return { loading, error, brandKit, setBrandKit, usage, analytics, refresh }
}

function BrandKitPanel() {
  const { loading, error, brandKit, refresh } = useCreatorsOverview()
  const [form, setForm] = useState<BrandKit>(brandKit)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState("")
  const [saveError, setSaveError] = useState("")

  useEffect(() => setForm(brandKit), [brandKit])

  async function onSave(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setSaveError("")
    try {
      await saveBrandKit(form)
      setNotice("Brand kit saved to database")
      await refresh()
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Save failed")
    } finally {
      setBusy(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 px-1 py-8 text-[12px] text-[color:var(--app-muted)]">
        <LoaderCircle className="h-4 w-4 animate-spin" />
        Loading brand kit…
      </div>
    )
  }

  return (
    <CrmPanel tint="dark" className="p-4">
      <h2 className="text-base font-semibold">Brand / Client Setup</h2>
      <p className="mt-1 text-[12px] text-[color:var(--app-muted)]">
        Synced to Neon per workspace — logos, colours, fonts and tone used across Content Studio, Publisher, Campaigns and Print.
      </p>
      {notice ? (
        <div className="mt-3 rounded-xl border border-[#2f9e6b]/40 bg-[#d8f0e4] px-3 py-2 text-[12px] font-medium text-[#1c1f2a]">
          {notice}
        </div>
      ) : null}
      {error || saveError ? (
        <div className="mt-3 rounded-xl border border-[#e8a39a] bg-[#fde8e4] px-3 py-2 text-[12px] text-[#9b2c1f]">
          {saveError || error}
        </div>
      ) : null}
      <form onSubmit={onSave} className="mt-4 grid gap-3 sm:grid-cols-2">
        {(
          [
            ["brandName", "Brand name"],
            ["logoUrl", "Logo URL"],
            ["fontHeading", "Heading font"],
            ["fontBody", "Body font"],
            ["instagram", "Instagram"],
            ["facebook", "Facebook"],
            ["youtube", "YouTube"],
            ["linkedin", "LinkedIn"],
          ] as const
        ).map(([key, label]) => (
          <label key={key} className="block text-[12px] text-[color:var(--app-muted)]">
            {label}
            <input
              value={form[key] || ""}
              onChange={(e) => setForm((c) => ({ ...c, [key]: e.target.value }))}
              className={fieldClass}
            />
          </label>
        ))}
        <label className="block text-[12px] text-[color:var(--app-muted)]">
          Primary colour
          <input
            type="color"
            value={form.primaryColor || "#f04420"}
            onChange={(e) => setForm((c) => ({ ...c, primaryColor: e.target.value }))}
            className="mt-1 h-10 w-full cursor-pointer rounded-xl border border-[color:var(--app-border)] bg-[var(--app-input)]"
          />
        </label>
        <label className="block text-[12px] text-[color:var(--app-muted)]">
          Secondary colour
          <input
            type="color"
            value={form.secondaryColor || "#1c1f2a"}
            onChange={(e) => setForm((c) => ({ ...c, secondaryColor: e.target.value }))}
            className="mt-1 h-10 w-full cursor-pointer rounded-xl border border-[color:var(--app-border)] bg-[var(--app-input)]"
          />
        </label>
        <label className="block text-[12px] text-[color:var(--app-muted)] sm:col-span-2">
          Audience
          <input
            value={form.audience || ""}
            onChange={(e) => setForm((c) => ({ ...c, audience: e.target.value }))}
            placeholder="e.g. Urban parents 25–40 in Karnataka"
            className={fieldClass}
          />
        </label>
        <label className="block text-[12px] text-[color:var(--app-muted)] sm:col-span-2">
          Objectives
          <textarea
            value={form.objectives || ""}
            onChange={(e) => setForm((c) => ({ ...c, objectives: e.target.value }))}
            rows={2}
            placeholder="Awareness, leads, launches…"
            className={cn(fieldClass, "resize-y")}
          />
        </label>
        <label className="block text-[12px] text-[color:var(--app-muted)] sm:col-span-2">
          Tone of voice
          <textarea
            value={form.tone || ""}
            onChange={(e) => setForm((c) => ({ ...c, tone: e.target.value }))}
            rows={3}
            className={cn(fieldClass, "resize-y")}
          />
        </label>
        <div className="grid gap-2 sm:col-span-2 sm:grid-cols-4">
          {(
            [
              ["videosTotal", "Videos plan"],
              ["aiVideosTotal", "AI videos plan"],
              ["boostsTotal", "Boosts plan"],
              ["printOrdersTotal", "Print plan"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="block text-[12px] text-[color:var(--app-muted)]">
              {label}
              <input
                type="number"
                min={1}
                value={form[key] ?? 0}
                onChange={(e) => setForm((c) => ({ ...c, [key]: Number(e.target.value) || 0 }))}
                className={fieldClass}
              />
            </label>
          ))}
        </div>
        <button
          type="submit"
          disabled={busy}
          className="inline-flex h-10 items-center justify-center rounded-xl bg-[#f04420] px-4 text-[13px] font-semibold text-white sm:col-span-2 disabled:opacity-60"
        >
          Save brand kit
        </button>
      </form>
      <div
        className="mt-4 rounded-2xl border border-[color:var(--app-border)] p-4"
        style={{ borderColor: form.primaryColor }}
      >
        <p className="text-[11px] uppercase tracking-[0.14em] text-[color:var(--app-faint)]">Preview</p>
        <p className="mt-2 text-lg font-semibold" style={{ color: form.secondaryColor, fontFamily: form.fontHeading }}>
          {form.brandName || "Your brand"}
        </p>
        <p className="mt-1 text-[13px]" style={{ color: form.primaryColor, fontFamily: form.fontBody }}>
          {form.tone || "Tone preview"}
        </p>
      </div>
    </CrmPanel>
  )
}

function UsagePanel() {
  const { loading, error, usage } = useCreatorsOverview()
  if (loading) {
    return (
      <div className="flex items-center gap-2 px-1 py-8 text-[12px] text-[color:var(--app-muted)]">
        <LoaderCircle className="h-4 w-4 animate-spin" />
        Loading usage…
      </div>
    )
  }
  if (error) {
    return (
      <div className="rounded-xl border border-[#e8a39a] bg-[#fde8e4] px-3 py-2 text-[12px] text-[#9b2c1f]">
        {error}
      </div>
    )
  }
  return (
    <div className="space-y-3">
      <CrmPanel tint="dark" className="p-4">
        <h2 className="text-base font-semibold">Plan usage</h2>
        <p className="mt-1 text-[12px] text-[color:var(--app-muted)]">
          Live counts from Content Studio, Boost &amp; PR, and Design &amp; Print. Plan ceilings come from Brand Kit.
        </p>
      </CrmPanel>
      <div className="grid gap-2 sm:grid-cols-2">
        <Meter label="Videos / reels" used={usage?.videos.used || 0} total={usage?.videos.total || 8} />
        <Meter label="AI videos (est.)" used={usage?.aiVideos.used || 0} total={usage?.aiVideos.total || 4} />
        <Meter label="Boosts" used={usage?.boosts.used || 0} total={usage?.boosts.total || 5} />
        <Meter label="Print orders" used={usage?.printOrders.used || 0} total={usage?.printOrders.total || 10} />
      </div>
    </div>
  )
}

function AnalyticsPanel() {
  const { loading, error, analytics } = useCreatorsOverview()
  if (loading) {
    return (
      <div className="flex items-center gap-2 px-1 py-8 text-[12px] text-[color:var(--app-muted)]">
        <LoaderCircle className="h-4 w-4 animate-spin" />
        Loading analytics…
      </div>
    )
  }
  if (error) {
    return (
      <div className="rounded-xl border border-[#e8a39a] bg-[#fde8e4] px-3 py-2 text-[12px] text-[#9b2c1f]">
        {error}
      </div>
    )
  }

  const cards = [
    { label: "Campaign reach", value: analytics.campaignReach || 0 },
    { label: "Campaign engagement", value: analytics.campaignEngagement || 0 },
    { label: "Conversions", value: analytics.campaignConversions || 0 },
    { label: "Published posts", value: analytics.postsPublished || 0 },
    { label: "Scheduled posts", value: analytics.postsScheduled || 0 },
    { label: "Live boosts", value: analytics.boostsLive || 0 },
    { label: "Ad impressions", value: analytics.adImpressions || 0 },
    { label: "Ad clicks", value: analytics.adClicks || 0 },
    { label: "Ad spend ₹", value: Math.round(analytics.adSpend || 0) },
    { label: "Active campaigns", value: analytics.campaignsActive || 0 },
    { label: "Influencers", value: analytics.influencers || 0 },
    { label: "Collaborations", value: analytics.collaborations || 0 },
    { label: "Design projects", value: analytics.designs || 0 },
    { label: "Print delivered", value: analytics.printDelivered || 0 },
    { label: "PR coverage", value: analytics.prCoverage || 0 },
    { label: "Pending approvals", value: analytics.pendingApprovals || 0 },
  ]

  return (
    <div className="space-y-3">
      <CrmPanel tint="dark" className="p-4">
        <h2 className="text-base font-semibold">Performance &amp; Reports</h2>
        <p className="mt-1 text-[12px] text-[color:var(--app-muted)]">
          Aggregated live from Campaign Planner, Publisher, Boost &amp; PR, Influencer Hub and Design &amp; Print.
        </p>
      </CrmPanel>
      <div className="grid gap-2 sm:grid-cols-3">
        {cards.map((c) => (
          <CrmPanel key={c.label} tint="glass" className="p-4">
            <p className="text-[11px] text-[color:var(--app-muted)]">{c.label}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{c.value.toLocaleString()}</p>
          </CrmPanel>
        ))}
      </div>
    </div>
  )
}

function ApprovalsPanel() {
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [approvals, setApprovals] = useState<CreatorsApproval[]>([])

  const refresh = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      const data = await fetchCreatorsApprovals()
      setApprovals(data.approvals || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load approvals")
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

  async function decide(item: CreatorsApproval, decision: "approve" | "changes") {
    setBusy(true)
    setError("")
    try {
      await decideCreatorsApproval(item.source, item.id, decision)
      setNotice(decision === "approve" ? "Approved" : "Marked for changes")
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Decision failed")
    } finally {
      setBusy(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 px-1 py-8 text-[12px] text-[color:var(--app-muted)]">
        <LoaderCircle className="h-4 w-4 animate-spin" />
        Loading approvals…
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <CrmPanel tint="dark" className="p-4">
        <h2 className="text-base font-semibold">Approvals</h2>
        <p className="mt-1 text-[12px] text-[color:var(--app-muted)]">
          Pending items from Content Studio, Publisher and Design &amp; Print — decide here without WhatsApp.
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
      <CrmPanel tint="glass" className="overflow-hidden p-0">
        {approvals.length === 0 ? (
          <p className="px-4 py-8 text-center text-[13px] text-[color:var(--app-muted)]">No pending items.</p>
        ) : (
          <ul className="divide-y divide-[color:var(--app-border)]">
            {approvals.map((a) => (
              <li key={`${a.source}-${a.id}`} className="px-4 py-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-[13px] font-medium">{a.title}</p>
                    <p className="text-[11px] text-[color:var(--app-muted)]">
                      {a.module}
                      {a.meta ? ` · ${a.meta}` : ""} · {a.status}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Link
                      to={a.href}
                      className="inline-flex h-8 items-center rounded-lg border border-[color:var(--app-border)] px-2.5 text-[11px] font-medium"
                    >
                      Open
                    </Link>
                    {a.status === "pending" || a.status === "changes" ? (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void decide(a, "approve")}
                          className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#2f9e6b] px-2.5 text-[11px] font-semibold text-white"
                        >
                          <Check className="size-3" /> Approve
                        </button>
                        {a.status === "pending" ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void decide(a, "changes")}
                            className="h-8 rounded-lg border border-[color:var(--app-border)] px-2.5 text-[11px] font-medium"
                          >
                            Request changes
                          </button>
                        ) : null}
                      </>
                    ) : null}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CrmPanel>
    </div>
  )
}

export function CreatorsModuleScreen({ moduleId }: { moduleId: CreatorsModuleId }) {
  return (
    <div className="space-y-3">
      {moduleId === "brand-kit" ? <BrandKitPanel /> : null}
      {moduleId === "content-studio" ? <ContentStudio /> : null}
      {moduleId === "publisher" ? <Publisher /> : null}
      {moduleId === "influencer-hub" ? <InfluencerHub /> : null}
      {moduleId === "boost-pr" ? <BoostPr /> : null}
      {moduleId === "campaign-planner" ? <CampaignPlanner /> : null}
      {moduleId === "design-print" ? <DesignPrint /> : null}
      {moduleId === "usage" ? <UsagePanel /> : null}
      {moduleId === "analytics" ? <AnalyticsPanel /> : null}
      {moduleId === "approvals" ? <ApprovalsPanel /> : null}
    </div>
  )
}
