import { useCallback, useEffect, useState, type FormEvent } from "react"
import { Link } from "react-router-dom"
import { LoaderCircle, Plus } from "lucide-react"
import { CrmPanel } from "../crm/CrmChrome"
import { cn } from "../../lib/cn"
import {
  AD_PLATFORM_LABELS,
  createBoost,
  createPrContact,
  createPrCoverage,
  createPrRelease,
  distributePrRelease,
  fetchBoostCampaigns,
  fetchBoostPrOverview,
  fetchPrContacts,
  fetchPrCoverage,
  fetchPrOutreach,
  fetchPrReleases,
  launchBoost,
  refreshBoost,
  setBoostStatus,
  updatePrOutreach,
  updatePrRelease,
  type BoostCampaign,
  type PrContact,
  type PrCoverage,
  type PrOutreach,
  type PrRelease,
} from "../../lib/boost-pr-api"
import { EMPTY_BRAND_KIT, fetchBrandKit } from "../../lib/creators-api"
import { WORKSPACE_CHANGE_EVENT } from "../../lib/workspaces"

type Section = "boost" | "pr"
type PrTab = "contacts" | "releases" | "outreach" | "coverage"

const fieldClass =
  "mt-1 w-full rounded-xl border border-[color:var(--app-border)] bg-[var(--app-input)] px-3 py-2 text-sm text-[var(--app-ink)] outline-none placeholder:text-[color:var(--app-faint)] focus:border-[#f04420]/60"

function inr(n: number) {
  return `₹${Number(n || 0).toLocaleString("en-IN")}`
}

function statusTone(status: string) {
  if (status === "live" || status === "covered" || status === "distributed") return "bg-[#d8f0e4] text-[#1c5c3a]"
  if (status === "failed" || status === "declined") return "bg-[#fde8e4] text-[#9b2c1f]"
  if (status === "paused" || status === "sent" || status === "ready") return "bg-[#fff0e8] text-[#b33a14]"
  return "bg-[var(--app-soft)] text-[color:var(--app-muted)]"
}

export function BoostPr() {
  const [brandName, setBrandName] = useState("")
  const [section, setSection] = useState<Section>("boost")
  const [prTab, setPrTab] = useState<PrTab>("contacts")
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [metrics, setMetrics] = useState<Record<string, number>>({})
  const [campaigns, setCampaigns] = useState<BoostCampaign[]>([])
  const [contacts, setContacts] = useState<PrContact[]>([])
  const [releases, setReleases] = useState<PrRelease[]>([])
  const [outreach, setOutreach] = useState<PrOutreach[]>([])
  const [coverage, setCoverage] = useState<PrCoverage[]>([])
  const [showBoostForm, setShowBoostForm] = useState(false)
  const [boostForm, setBoostForm] = useState({
    creativeTitle: "",
    brandName: "",
    campaignName: "",
    campaignId: "",
    adPlatform: "instagram_ads",
    adAccount: "",
    audience: "Lookalike · India · 25-44",
    budgetInr: "10000",
    startsOn: "",
    endsOn: "",
    objective: "awareness",
  })
  const [contactForm, setContactForm] = useState({
    name: "",
    outlet: "",
    beat: "",
    email: "",
    phone: "",
    city: "",
  })
  const [releaseForm, setReleaseForm] = useState({
    title: "",
    body: "",
    campaignName: "",
  })
  const [coverageForm, setCoverageForm] = useState({
    outlet: "",
    headline: "",
    url: "",
    publishedOn: "",
    sentiment: "neutral",
    releaseId: "",
  })

  const refresh = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      const [overview, boosts, cts, rels, out, cov, brand] = await Promise.all([
        fetchBoostPrOverview(),
        fetchBoostCampaigns(),
        fetchPrContacts(),
        fetchPrReleases(),
        fetchPrOutreach(),
        fetchPrCoverage(),
        fetchBrandKit().catch(() => ({ brandKit: EMPTY_BRAND_KIT })),
      ])
      setMetrics(overview.metrics || {})
      setCampaigns(boosts.campaigns || [])
      setContacts(cts.contacts || [])
      setReleases(rels.releases || [])
      setOutreach(out.outreach || [])
      setCoverage(cov.coverage || [])
      const name = brand.brandKit?.brandName || ""
      setBrandName(name)
      setBoostForm((f) => ({ ...f, brandName: f.brandName || name }))
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load Boost & PR")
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
    setBoostForm((f) => ({ ...f, brandName: brandName || f.brandName }))
  }, [brandName])

  async function onCreateBoost(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError("")
    try {
      await createBoost({
        ...boostForm,
        budgetInr: Number(boostForm.budgetInr) || 0,
      })
      setNotice("Promotion drafted — launch to connect ad account & create campaign")
      setShowBoostForm(false)
      setBoostForm((f) => ({ ...f, creativeTitle: "", campaignName: "", campaignId: "" }))
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create promotion")
    } finally {
      setBusy(false)
    }
  }

  async function onLaunch(id: string) {
    setBusy(true)
    setError("")
    try {
      const res = await launchBoost(id)
      setNotice(res.message || "Campaign live")
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Launch failed")
    } finally {
      setBusy(false)
    }
  }

  async function onRefreshMetrics(id: string) {
    setBusy(true)
    setError("")
    try {
      const res = await refreshBoost(id)
      setNotice(res.message || "Metrics updated")
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Refresh failed")
    } finally {
      setBusy(false)
    }
  }

  async function onCreateContact(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError("")
    try {
      await createPrContact(contactForm)
      setNotice("Media contact added")
      setContactForm({ name: "", outlet: "", beat: "", email: "", phone: "", city: "" })
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add contact")
    } finally {
      setBusy(false)
    }
  }

  async function onCreateRelease(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError("")
    try {
      await createPrRelease({
        title: releaseForm.title,
        body: releaseForm.body,
        brandName: brandName || "",
        campaignName: releaseForm.campaignName,
        status: "draft",
      })
      setNotice("Press release drafted")
      setReleaseForm({ title: "", body: "", campaignName: "" })
      setPrTab("releases")
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create release")
    } finally {
      setBusy(false)
    }
  }

  async function onDistribute(id: string) {
    setBusy(true)
    setError("")
    try {
      const res = await distributePrRelease(id)
      setNotice(res.message || "Distributed")
      setPrTab("outreach")
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Distribution failed")
    } finally {
      setBusy(false)
    }
  }

  async function onCreateCoverage(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError("")
    try {
      await createPrCoverage({
        ...coverageForm,
        releaseId: coverageForm.releaseId || null,
      })
      setNotice("Coverage logged")
      setCoverageForm({ outlet: "", headline: "", url: "", publishedOn: "", sentiment: "neutral", releaseId: "" })
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not log coverage")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-3">
      <CrmPanel tint="dark" className="p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold">Boost &amp; PR</h2>
            <p className="mt-1 max-w-xl text-[12px] text-[color:var(--app-muted)]">
              Turn organic creatives into paid promotions and media outreach — budgets, audiences, press, and coverage in one place.
            </p>
          </div>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setSection("boost")}
              className={cn(
                "h-8 rounded-lg px-3 text-[11px] font-semibold",
                section === "boost" ? "bg-[#f04420] text-white" : "border border-[color:var(--app-border)]",
              )}
            >
              Boost / Paid
            </button>
            <button
              type="button"
              onClick={() => setSection("pr")}
              className={cn(
                "h-8 rounded-lg px-3 text-[11px] font-semibold",
                section === "pr" ? "bg-[#f04420] text-white" : "border border-[color:var(--app-border)]",
              )}
            >
              PR Management
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {(
            [
              ["Live ads", metrics.boostsLive],
              ["Spend", inr(metrics.spendTotal || 0)],
              ["Impressions", metrics.impressions],
              ["CTR", `${metrics.ctr ?? 0}%`],
              ["Contacts", metrics.contacts],
              ["Coverage", metrics.coverage],
            ] as const
          ).map(([label, value]) => (
            <div key={label} className="rounded-xl border border-[color:var(--app-border)] bg-[var(--app-soft)] px-3 py-2">
              <p className="text-[10px] uppercase tracking-[0.12em] text-[color:var(--app-faint)]">{label}</p>
              <p className="mt-0.5 text-lg font-semibold tabular-nums">{value ?? 0}</p>
            </div>
          ))}
        </div>

        <p className="mt-3 text-[11px] text-[color:var(--app-muted)]">
          Linked with{" "}
          <Link to="/creators/campaign-planner" className="font-medium text-[#f04420]">
            Campaign Planner
          </Link>
          ,{" "}
          <Link to="/creators/content-studio" className="font-medium text-[#f04420]">
            Content Studio
          </Link>
          ,{" "}
          <Link to="/creators/publisher" className="font-medium text-[#f04420]">
            Publisher
          </Link>
          , and{" "}
          <Link to="/creators/analytics" className="font-medium text-[#f04420]">
            Reports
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

      {loading ? (
        <div className="flex items-center gap-2 px-1 py-8 text-[12px] text-[color:var(--app-muted)]">
          <LoaderCircle className="h-4 w-4 animate-spin" />
          Loading Boost &amp; PR…
        </div>
      ) : section === "boost" ? (
        <>
          <CrmPanel tint="dark" className="p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold">Paid promotions</h3>
                <p className="text-[11px] text-[color:var(--app-muted)]">
                  Facebook, Instagram, Google, LinkedIn — budgets, targeting, creatives, performance.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowBoostForm((v) => !v)}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-[color:var(--app-border)] px-2.5 text-[11px] font-medium"
              >
                <Plus className="h-3.5 w-3.5" />
                New promotion
              </button>
            </div>

            {showBoostForm ? (
              <form onSubmit={onCreateBoost} className="mt-3 grid gap-2 sm:grid-cols-2">
                <label className="text-[11px] font-medium sm:col-span-2">
                  Selected creative
                  <input
                    value={boostForm.creativeTitle}
                    onChange={(e) => setBoostForm((f) => ({ ...f, creativeTitle: e.target.value }))}
                    className={fieldClass}
                    placeholder="Post / reel title from Content Studio"
                    required
                  />
                </label>
                <label className="text-[11px] font-medium">
                  Brand
                  <input
                    value={boostForm.brandName}
                    onChange={(e) => setBoostForm((f) => ({ ...f, brandName: e.target.value }))}
                    className={fieldClass}
                  />
                </label>
                <label className="text-[11px] font-medium">
                  Campaign name
                  <input
                    value={boostForm.campaignName}
                    onChange={(e) => setBoostForm((f) => ({ ...f, campaignName: e.target.value }))}
                    className={fieldClass}
                  />
                </label>
                <label className="text-[11px] font-medium">
                  Campaign ID
                  <input
                    value={boostForm.campaignId}
                    onChange={(e) => setBoostForm((f) => ({ ...f, campaignId: e.target.value }))}
                    className={fieldClass}
                    placeholder="Optional planner ID"
                  />
                </label>
                <label className="text-[11px] font-medium">
                  Platform
                  <select
                    value={boostForm.adPlatform}
                    onChange={(e) => setBoostForm((f) => ({ ...f, adPlatform: e.target.value }))}
                    className={fieldClass}
                  >
                    {Object.entries(AD_PLATFORM_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-[11px] font-medium">
                  Ad account
                  <input
                    value={boostForm.adAccount}
                    onChange={(e) => setBoostForm((f) => ({ ...f, adAccount: e.target.value }))}
                    className={fieldClass}
                    placeholder="act_123… / customer ID"
                    required
                  />
                </label>
                <label className="text-[11px] font-medium">
                  Budget (₹)
                  <input
                    value={boostForm.budgetInr}
                    onChange={(e) => setBoostForm((f) => ({ ...f, budgetInr: e.target.value }))}
                    className={fieldClass}
                    required
                  />
                </label>
                <label className="text-[11px] font-medium sm:col-span-2">
                  Target audience
                  <input
                    value={boostForm.audience}
                    onChange={(e) => setBoostForm((f) => ({ ...f, audience: e.target.value }))}
                    className={fieldClass}
                  />
                </label>
                <label className="text-[11px] font-medium">
                  Start
                  <input
                    type="date"
                    value={boostForm.startsOn}
                    onChange={(e) => setBoostForm((f) => ({ ...f, startsOn: e.target.value }))}
                    className={fieldClass}
                  />
                </label>
                <label className="text-[11px] font-medium">
                  End
                  <input
                    type="date"
                    value={boostForm.endsOn}
                    onChange={(e) => setBoostForm((f) => ({ ...f, endsOn: e.target.value }))}
                    className={fieldClass}
                  />
                </label>
                <label className="text-[11px] font-medium sm:col-span-2">
                  Objective
                  <select
                    value={boostForm.objective}
                    onChange={(e) => setBoostForm((f) => ({ ...f, objective: e.target.value }))}
                    className={fieldClass}
                  >
                    {["awareness", "traffic", "engagement", "leads", "conversions", "sales"].map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="flex gap-2 sm:col-span-2">
                  <button
                    type="submit"
                    disabled={busy}
                    className="h-10 rounded-xl bg-[#f04420] px-4 text-[12px] font-semibold text-white disabled:opacity-60"
                  >
                    Create promotion
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowBoostForm(false)}
                    className="h-10 rounded-xl border border-[color:var(--app-border)] px-4 text-[12px] font-medium"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : null}
          </CrmPanel>

          <CrmPanel tint="glass" className="overflow-hidden p-0">
            {campaigns.length === 0 ? (
              <p className="px-4 py-8 text-center text-[12px] text-[color:var(--app-muted)]">
                No promotions yet. Create one to connect an ad account and track performance.
              </p>
            ) : (
              <ul className="divide-y divide-[color:var(--app-border)]">
                {campaigns.map((c) => (
                  <li key={c.id} className="px-4 py-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-[13px] font-semibold">{c.creativeTitle}</p>
                          <span className={cn("rounded-md px-1.5 py-0.5 text-[10px] font-medium", statusTone(c.status))}>
                            {c.status}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-[color:var(--app-muted)]">
                          {AD_PLATFORM_LABELS[c.adPlatform] || c.adPlatform}
                          {c.adAccount ? ` · ${c.adAccount}` : ""}
                          {" · "}
                          {inr(c.budgetInr)} · {c.objective}
                          {c.audience ? ` · ${c.audience}` : ""}
                        </p>
                        {c.externalCampaignId ? (
                          <p className="mt-0.5 text-[10px] text-[color:var(--app-faint)]">
                            Ext {c.externalCampaignId} / {c.externalAdId}
                          </p>
                        ) : null}
                        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-[color:var(--app-muted)]">
                          <span>Imp {c.metrics.impressions.toLocaleString()}</span>
                          <span>Reach {c.metrics.reach.toLocaleString()}</span>
                          <span>Clicks {c.metrics.clicks.toLocaleString()}</span>
                          <span>CPC {inr(c.metrics.cpc)}</span>
                          <span>CPM {inr(c.metrics.cpm)}</span>
                          <span>CTR {c.metrics.ctr}%</span>
                          <span>Conv {c.metrics.conversions}</span>
                          <span>Spend {inr(c.metrics.spend)}</span>
                          <span>ROAS {c.metrics.roas}x</span>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {["draft", "failed", "paused"].includes(c.status) ? (
                          <button
                            type="button"
                            disabled={busy || !c.adAccount}
                            onClick={() => void onLaunch(c.id)}
                            className="h-7 rounded-lg bg-[#f04420] px-2 text-[10px] font-semibold text-white disabled:opacity-50"
                          >
                            Launch
                          </button>
                        ) : null}
                        {c.status === "live" ? (
                          <>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void onRefreshMetrics(c.id)}
                              className="h-7 rounded-lg border border-[color:var(--app-border)] px-2 text-[10px] font-medium"
                            >
                              Refresh metrics
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void setBoostStatus(c.id, "paused").then(refresh)}
                              className="h-7 rounded-lg border border-[color:var(--app-border)] px-2 text-[10px] font-medium"
                            >
                              Pause
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void setBoostStatus(c.id, "ended").then(refresh)}
                              className="h-7 rounded-lg border border-[color:var(--app-border)] px-2 text-[10px] font-medium"
                            >
                              End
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
        </>
      ) : (
        <>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["contacts", "Media contacts"],
                ["releases", "Press releases"],
                ["outreach", "Outreach"],
                ["coverage", "Coverage"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setPrTab(id)}
                className={cn(
                  "h-8 rounded-lg px-2.5 text-[11px] font-medium",
                  prTab === id ? "bg-[var(--app-soft)] font-semibold" : "border border-[color:var(--app-border)]",
                )}
              >
                {label}
              </button>
            ))}
          </div>

          {prTab === "contacts" ? (
            <>
              <CrmPanel tint="dark" className="p-4">
                <h3 className="text-sm font-semibold">Add media contact</h3>
                <form onSubmit={onCreateContact} className="mt-3 grid gap-2 sm:grid-cols-2">
                  <input
                    value={contactForm.name}
                    onChange={(e) => setContactForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="Name"
                    className={fieldClass}
                    required
                  />
                  <input
                    value={contactForm.outlet}
                    onChange={(e) => setContactForm((f) => ({ ...f, outlet: e.target.value }))}
                    placeholder="Outlet"
                    className={fieldClass}
                  />
                  <input
                    value={contactForm.beat}
                    onChange={(e) => setContactForm((f) => ({ ...f, beat: e.target.value }))}
                    placeholder="Beat / desk"
                    className={fieldClass}
                  />
                  <input
                    value={contactForm.city}
                    onChange={(e) => setContactForm((f) => ({ ...f, city: e.target.value }))}
                    placeholder="City"
                    className={fieldClass}
                  />
                  <input
                    value={contactForm.email}
                    onChange={(e) => setContactForm((f) => ({ ...f, email: e.target.value }))}
                    placeholder="Email"
                    className={fieldClass}
                  />
                  <input
                    value={contactForm.phone}
                    onChange={(e) => setContactForm((f) => ({ ...f, phone: e.target.value }))}
                    placeholder="Phone"
                    className={fieldClass}
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="h-10 rounded-xl bg-[#f04420] text-[12px] font-semibold text-white sm:col-span-2"
                  >
                    Save contact
                  </button>
                </form>
              </CrmPanel>
              <CrmPanel tint="glass" className="overflow-hidden p-0">
                <ul className="divide-y divide-[color:var(--app-border)]">
                  {contacts.length === 0 ? (
                    <li className="px-4 py-6 text-[12px] text-[color:var(--app-muted)]">No media contacts yet.</li>
                  ) : (
                    contacts.map((c) => (
                      <li key={c.id} className="px-4 py-3">
                        <p className="text-[13px] font-medium">{c.name}</p>
                        <p className="text-[11px] text-[color:var(--app-muted)]">
                          {[c.outlet, c.beat, c.city, c.email].filter(Boolean).join(" · ")}
                        </p>
                      </li>
                    ))
                  )}
                </ul>
              </CrmPanel>
            </>
          ) : null}

          {prTab === "releases" ? (
            <>
              <CrmPanel tint="dark" className="p-4">
                <h3 className="text-sm font-semibold">Press release</h3>
                <form onSubmit={onCreateRelease} className="mt-3 space-y-2">
                  <input
                    value={releaseForm.title}
                    onChange={(e) => setReleaseForm((f) => ({ ...f, title: e.target.value }))}
                    placeholder="Headline"
                    className={fieldClass}
                    required
                  />
                  <input
                    value={releaseForm.campaignName}
                    onChange={(e) => setReleaseForm((f) => ({ ...f, campaignName: e.target.value }))}
                    placeholder="Campaign (optional)"
                    className={fieldClass}
                  />
                  <textarea
                    value={releaseForm.body}
                    onChange={(e) => setReleaseForm((f) => ({ ...f, body: e.target.value }))}
                    rows={5}
                    placeholder={`${brandName || "Brand"} announces…`}
                    className={cn(fieldClass, "resize-y")}
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="h-10 rounded-xl bg-[#f04420] px-4 text-[12px] font-semibold text-white"
                  >
                    Save draft
                  </button>
                </form>
              </CrmPanel>
              <CrmPanel tint="glass" className="overflow-hidden p-0">
                <ul className="divide-y divide-[color:var(--app-border)]">
                  {releases.map((r) => (
                    <li key={r.id} className="px-4 py-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-[13px] font-semibold">{r.title}</p>
                            <span className={cn("rounded-md px-1.5 py-0.5 text-[10px] font-medium", statusTone(r.status))}>
                              {r.status}
                            </span>
                          </div>
                          <p className="mt-1 line-clamp-2 text-[12px] text-[color:var(--app-muted)]">{r.body || "—"}</p>
                        </div>
                        <div className="flex gap-1">
                          {r.status === "draft" ? (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void updatePrRelease(r.id, { status: "ready" }).then(refresh)}
                              className="h-7 rounded-lg border border-[color:var(--app-border)] px-2 text-[10px] font-medium"
                            >
                              Mark ready
                            </button>
                          ) : null}
                          {["draft", "ready"].includes(r.status) ? (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void onDistribute(r.id)}
                              className="h-7 rounded-lg bg-[#f04420] px-2 text-[10px] font-semibold text-white"
                            >
                              Distribute
                            </button>
                          ) : null}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </CrmPanel>
            </>
          ) : null}

          {prTab === "outreach" ? (
            <CrmPanel tint="glass" className="overflow-hidden p-0">
              <ul className="divide-y divide-[color:var(--app-border)]">
                {outreach.length === 0 ? (
                  <li className="px-4 py-6 text-[12px] text-[color:var(--app-muted)]">
                    No outreach yet. Distribute a press release to media contacts.
                  </li>
                ) : (
                  outreach.map((o) => (
                    <li key={o.id} className="px-4 py-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-[13px] font-medium">{o.contactName || "Contact"} · {o.outlet || "—"}</p>
                          <p className="text-[11px] text-[color:var(--app-muted)]">{o.releaseTitle || "Release"}</p>
                          <span className={cn("mt-1 inline-block rounded-md px-1.5 py-0.5 text-[10px] font-medium", statusTone(o.status))}>
                            {o.status}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {["sent", "queued"].includes(o.status) ? (
                            <>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void updatePrOutreach(o.id, { status: "replied" }).then(refresh)}
                                className="h-7 rounded-lg border border-[color:var(--app-border)] px-2 text-[10px] font-medium"
                              >
                                Replied
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void updatePrOutreach(o.id, { status: "declined" }).then(refresh)}
                                className="h-7 rounded-lg border border-[color:var(--app-border)] px-2 text-[10px] font-medium"
                              >
                                Declined
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void updatePrOutreach(o.id, { status: "covered" }).then(refresh)}
                                className="h-7 rounded-lg border border-[color:var(--app-border)] px-2 text-[10px] font-medium"
                              >
                                Covered
                              </button>
                            </>
                          ) : null}
                        </div>
                      </div>
                    </li>
                  ))
                )}
              </ul>
            </CrmPanel>
          ) : null}

          {prTab === "coverage" ? (
            <>
              <CrmPanel tint="dark" className="p-4">
                <h3 className="text-sm font-semibold">Log media coverage</h3>
                <form onSubmit={onCreateCoverage} className="mt-3 grid gap-2 sm:grid-cols-2">
                  <input
                    value={coverageForm.outlet}
                    onChange={(e) => setCoverageForm((f) => ({ ...f, outlet: e.target.value }))}
                    placeholder="Outlet"
                    className={fieldClass}
                    required
                  />
                  <input
                    value={coverageForm.headline}
                    onChange={(e) => setCoverageForm((f) => ({ ...f, headline: e.target.value }))}
                    placeholder="Headline"
                    className={fieldClass}
                    required
                  />
                  <input
                    value={coverageForm.url}
                    onChange={(e) => setCoverageForm((f) => ({ ...f, url: e.target.value }))}
                    placeholder="URL"
                    className={cn(fieldClass, "sm:col-span-2")}
                  />
                  <input
                    type="date"
                    value={coverageForm.publishedOn}
                    onChange={(e) => setCoverageForm((f) => ({ ...f, publishedOn: e.target.value }))}
                    className={fieldClass}
                  />
                  <select
                    value={coverageForm.sentiment}
                    onChange={(e) => setCoverageForm((f) => ({ ...f, sentiment: e.target.value }))}
                    className={fieldClass}
                  >
                    <option value="positive">Positive</option>
                    <option value="neutral">Neutral</option>
                    <option value="negative">Negative</option>
                  </select>
                  <select
                    value={coverageForm.releaseId}
                    onChange={(e) => setCoverageForm((f) => ({ ...f, releaseId: e.target.value }))}
                    className={cn(fieldClass, "sm:col-span-2")}
                  >
                    <option value="">Link release (optional)</option>
                    {releases.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.title}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    disabled={busy}
                    className="h-10 rounded-xl bg-[#f04420] text-[12px] font-semibold text-white sm:col-span-2"
                  >
                    Save coverage
                  </button>
                </form>
              </CrmPanel>
              <CrmPanel tint="glass" className="overflow-hidden p-0">
                <ul className="divide-y divide-[color:var(--app-border)]">
                  {coverage.length === 0 ? (
                    <li className="px-4 py-6 text-[12px] text-[color:var(--app-muted)]">No coverage logged yet.</li>
                  ) : (
                    coverage.map((c) => (
                      <li key={c.id} className="px-4 py-3">
                        <p className="text-[13px] font-medium">{c.headline}</p>
                        <p className="text-[11px] text-[color:var(--app-muted)]">
                          {c.outlet}
                          {c.publishedOn ? ` · ${c.publishedOn}` : ""}
                          {` · ${c.sentiment}`}
                          {c.url ? (
                            <>
                              {" · "}
                              <a href={c.url} target="_blank" rel="noreferrer" className="text-[#f04420]">
                                Link
                              </a>
                            </>
                          ) : null}
                        </p>
                      </li>
                    ))
                  )}
                </ul>
              </CrmPanel>
            </>
          ) : null}
        </>
      )}
    </div>
  )
}
