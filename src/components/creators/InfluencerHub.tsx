import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react"
import { Link } from "react-router-dom"
import { LoaderCircle, Plus, Search } from "lucide-react"
import { CrmPanel } from "../crm/CrmChrome"
import { cn } from "../../lib/cn"
import {
  COLLAB_FLOW,
  createCollaboration,
  createInfluencer,
  fetchCollaborations,
  fetchInfluencerOverview,
  fetchInfluencers,
  updateCollaboration,
  type Collaboration,
  type Influencer,
  type InfluencerOverview,
} from "../../lib/influencer-api"
import { WORKSPACE_CHANGE_EVENT } from "../../lib/workspaces"

type HubTab =
  | "overview"
  | "discover"
  | "database"
  | "social"
  | "requests"
  | "contracts"
  | "deliverables"
  | "performance"

const TABS: Array<{ id: HubTab; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "discover", label: "Discover" },
  { id: "database", label: "Database" },
  { id: "social", label: "Social profiles" },
  { id: "requests", label: "Collaboration requests" },
  { id: "contracts", label: "Contracts & deals" },
  { id: "deliverables", label: "Deliverables" },
  { id: "performance", label: "Performance" },
]

const fieldClass =
  "mt-1 w-full rounded-xl border border-[color:var(--app-border)] bg-[var(--app-input)] px-3 py-2 text-sm text-[var(--app-ink)] outline-none placeholder:text-[color:var(--app-faint)] focus:border-[#f04420]/60"

const emptyForm = {
  name: "",
  email: "",
  phone: "",
  niche: "Lifestyle",
  city: "Bengaluru",
  region: "Karnataka",
  network: "instagram",
  handle: "",
  followers: "",
  engagementRate: "",
  pricingInr: "",
  notes: "",
  upi: "",
}

const emptyCollab = {
  influencerId: "",
  campaignName: "",
  deliverables: "2 Reels + 3 Stories",
  paymentInr: "15000",
  notes: "",
}

function inr(value: number) {
  return `₹${Number(value || 0).toLocaleString("en-IN")}`
}

export function InfluencerHub() {
  const [tab, setTab] = useState<HubTab>("overview")
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [metrics, setMetrics] = useState<InfluencerOverview | null>(null)
  const [influencers, setInfluencers] = useState<Influencer[]>([])
  const [collaborations, setCollaborations] = useState<Collaboration[]>([])
  const [q, setQ] = useState("")
  const [niche, setNiche] = useState("")
  const [city, setCity] = useState("")
  const [platform, setPlatform] = useState("")
  const [form, setForm] = useState(emptyForm)
  const [collab, setCollab] = useState(emptyCollab)

  const refresh = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      const [overviewRes, listRes, collabRes] = await Promise.all([
        fetchInfluencerOverview(),
        fetchInfluencers({
          q,
          niche,
          city,
          platform,
        }),
        fetchCollaborations(),
      ])
      setMetrics(overviewRes.metrics)
      setInfluencers(listRes.influencers)
      setCollaborations(collabRes.collaborations)
      setCollab((c) => (c.influencerId || !listRes.influencers[0] ? c : { ...c, influencerId: listRes.influencers[0].id }))
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load Influencer Hub")
    } finally {
      setLoading(false)
    }
  }, [q, niche, city, platform])

  useEffect(() => {
    void refresh()
  }, [refresh])

  useEffect(() => {
    const onWs = () => void refresh()
    window.addEventListener(WORKSPACE_CHANGE_EVENT, onWs)
    return () => window.removeEventListener(WORKSPACE_CHANGE_EVENT, onWs)
  }, [refresh])

  const niches = useMemo(
    () => [...new Set(influencers.map((i) => i.niche).filter(Boolean))] as string[],
    [influencers],
  )
  const cities = useMemo(
    () => [...new Set(influencers.map((i) => i.locationCity).filter(Boolean))] as string[],
    [influencers],
  )

  async function onSaveInfluencer(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError("")
    setNotice("")
    try {
      await createInfluencer({
        name: form.name,
        email: form.email || undefined,
        phone: form.phone || undefined,
        niche: form.niche,
        category: form.niche,
        locationCity: form.city,
        locationRegion: form.region,
        followers: Number(form.followers) || 0,
        engagementRate: Number(form.engagementRate) || 0,
        pricingInr: form.pricingInr ? Number(form.pricingInr) : undefined,
        notes: form.notes || undefined,
        bankDetails: form.upi ? { upi: form.upi } : {},
        platforms: form.handle
          ? [
              {
                network: form.network,
                handle: form.handle.replace(/^@/, ""),
                followers: Number(form.followers) || 0,
              },
            ]
          : [],
      })
      setForm(emptyForm)
      setNotice("Influencer saved to database")
      setTab("database")
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed")
    } finally {
      setBusy(false)
    }
  }

  async function onCreateCollab(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError("")
    setNotice("")
    try {
      await createCollaboration({
        influencerId: collab.influencerId,
        campaignName: collab.campaignName,
        deliverables: collab.deliverables,
        paymentInr: Number(collab.paymentInr) || 0,
        notes: collab.notes || undefined,
        status: "negotiation",
      })
      setCollab((c) => ({ ...emptyCollab, influencerId: c.influencerId }))
      setNotice("Collaboration request created")
      setTab("requests")
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Collaboration failed")
    } finally {
      setBusy(false)
    }
  }

  async function onStatus(id: string, status: string) {
    setBusy(true)
    try {
      await updateCollaboration(id, { status })
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed")
    } finally {
      setBusy(false)
    }
  }

  const kpi = [
    { label: "Influencers onboarded", value: metrics?.totalInfluencers ?? "—" },
    { label: "Active collaborations", value: metrics?.activeCollaborations ?? "—" },
    { label: "Pending proposals", value: metrics?.pendingProposals ?? "—" },
    { label: "Campaigns with influencers", value: metrics?.campaignsWithInfluencers ?? "—" },
    { label: "Total influencer spend", value: metrics ? inr(metrics.totalSpend) : "—" },
  ]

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
        <div className="rounded-xl border border-[#b42318]/30 bg-[#fef3f2] px-3 py-2 text-[12px] text-[#b42318]">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div className="rounded-xl border border-[#2f9e6b]/40 bg-[#d8f0e4] px-3 py-2 text-[12px] font-medium">
          {notice}
        </div>
      ) : null}

      {loading ? (
        <CrmPanel tint="glass" className="min-h-[10rem]">
          <div className="flex h-40 items-center justify-center gap-2 text-[13px] text-[color:var(--app-muted)]">
            <LoaderCircle className="size-4 animate-spin" /> Loading Influencer Hub…
          </div>
        </CrmPanel>
      ) : null}

      {!loading && (tab === "overview" || tab === "performance") ? (
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
          {kpi.map((item) => (
            <CrmPanel key={item.label} tint="glass" className="p-3">
              <p className="text-[11px] text-[color:var(--app-muted)]">{item.label}</p>
              <p className="mt-1 text-xl font-semibold tabular-nums">{item.value}</p>
            </CrmPanel>
          ))}
        </div>
      ) : null}

      {!loading && tab === "overview" ? (
        <CrmPanel tint="dark" className="p-4">
          <h2 className="text-base font-semibold">Influencer Hub</h2>
          <p className="mt-1 text-[13px] text-[color:var(--app-muted)]">
            Database and relationship system for creators. Links to{" "}
            <Link className="font-medium text-[#f04420]" to="/creators/campaign-planner">
              Campaign Planner
            </Link>
            ,{" "}
            <Link className="font-medium text-[#f04420]" to="/creators/publisher">
              Publisher
            </Link>
            ,{" "}
            <Link className="font-medium text-[#f04420]" to="/creators/boost-pr">
              Boost &amp; PR
            </Link>
            , and CRM clients.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => setTab("discover")} className="h-9 rounded-xl bg-[#f04420] px-3 text-[12px] font-semibold text-white">
              Discover influencers
            </button>
            <button type="button" onClick={() => setTab("requests")} className="h-9 rounded-xl border border-[color:var(--app-border)] px-3 text-[12px] font-medium">
              Collaboration requests
            </button>
          </div>
          <div className="mt-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[color:var(--app-faint)]">
              Status flow
            </p>
            <p className="mt-1 text-[12px] text-[color:var(--app-muted)]">
              Negotiation → Confirmed → Content Pending → Published → Payment Completed
            </p>
          </div>
        </CrmPanel>
      ) : null}

      {!loading && (tab === "discover" || tab === "database") ? (
        <div className="space-y-3">
          <CrmPanel tint="dark" className="p-4">
            <div className="grid gap-2 sm:grid-cols-4">
              <label className="relative sm:col-span-2">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-[color:var(--app-faint)]" />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search by name, niche, city"
                  className={cn(fieldClass, "pl-9")}
                />
              </label>
              <select value={niche} onChange={(e) => setNiche(e.target.value)} className={fieldClass}>
                <option value="">All niches</option>
                {niches.map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
              <select value={city} onChange={(e) => setCity(e.target.value)} className={fieldClass}>
                <option value="">All cities</option>
                {cities.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <select value={platform} onChange={(e) => setPlatform(e.target.value)} className={fieldClass}>
                <option value="">All platforms</option>
                <option value="instagram">Instagram</option>
                <option value="youtube">YouTube</option>
                <option value="facebook">Facebook</option>
                <option value="linkedin">LinkedIn</option>
              </select>
            </div>
          </CrmPanel>

          {tab === "database" ? (
            <CrmPanel tint="dark" className="p-4">
              <h3 className="text-sm font-semibold">Add influencer</h3>
              <form onSubmit={onSaveInfluencer} className="mt-3 grid gap-2 sm:grid-cols-2">
                <input required value={form.name} onChange={(e) => setForm((c) => ({ ...c, name: e.target.value }))} placeholder="Name" className={fieldClass} />
                <input value={form.email} onChange={(e) => setForm((c) => ({ ...c, email: e.target.value }))} placeholder="Email" className={fieldClass} />
                <input value={form.phone} onChange={(e) => setForm((c) => ({ ...c, phone: e.target.value }))} placeholder="Phone" className={fieldClass} />
                <input value={form.niche} onChange={(e) => setForm((c) => ({ ...c, niche: e.target.value }))} placeholder="Niche / category" className={fieldClass} />
                <input value={form.city} onChange={(e) => setForm((c) => ({ ...c, city: e.target.value }))} placeholder="City" className={fieldClass} />
                <input value={form.region} onChange={(e) => setForm((c) => ({ ...c, region: e.target.value }))} placeholder="Region" className={fieldClass} />
                <select value={form.network} onChange={(e) => setForm((c) => ({ ...c, network: e.target.value }))} className={fieldClass}>
                  <option value="instagram">Instagram</option>
                  <option value="youtube">YouTube</option>
                  <option value="facebook">Facebook</option>
                  <option value="linkedin">LinkedIn</option>
                </select>
                <input value={form.handle} onChange={(e) => setForm((c) => ({ ...c, handle: e.target.value }))} placeholder="@handle" className={fieldClass} />
                <input value={form.followers} onChange={(e) => setForm((c) => ({ ...c, followers: e.target.value }))} placeholder="Followers" className={fieldClass} />
                <input value={form.engagementRate} onChange={(e) => setForm((c) => ({ ...c, engagementRate: e.target.value }))} placeholder="Engagement %" className={fieldClass} />
                <input value={form.pricingInr} onChange={(e) => setForm((c) => ({ ...c, pricingInr: e.target.value }))} placeholder="Pricing ₹" className={fieldClass} />
                <input value={form.upi} onChange={(e) => setForm((c) => ({ ...c, upi: e.target.value }))} placeholder="UPI / payment id" className={fieldClass} />
                <textarea value={form.notes} onChange={(e) => setForm((c) => ({ ...c, notes: e.target.value }))} placeholder="Portfolio / previous collabs" rows={2} className={cn(fieldClass, "resize-y sm:col-span-2")} />
                <button type="submit" disabled={busy} className="inline-flex h-10 items-center justify-center gap-1 rounded-xl bg-[#f04420] text-[12px] font-semibold text-white disabled:opacity-60 sm:col-span-2">
                  {busy ? <LoaderCircle className="size-3.5 animate-spin" /> : <Plus className="size-3.5" />}
                  Save influencer
                </button>
              </form>
            </CrmPanel>
          ) : null}

          <div className="grid gap-2 sm:grid-cols-2">
            {influencers.map((inf) => (
              <CrmPanel key={inf.id} tint="glass" className="p-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[13px] font-semibold">{inf.name}</p>
                    <p className="text-[11px] text-[color:var(--app-muted)]">
                      {inf.niche || "—"} · {inf.locationCity || "—"}
                    </p>
                  </div>
                  <span className="text-[11px] font-medium tabular-nums">
                    {inf.pricingInr != null ? inr(inf.pricingInr) : "—"}
                  </span>
                </div>
                <p className="mt-2 text-[11px] text-[color:var(--app-muted)]">
                  {inf.followers.toLocaleString("en-IN")} followers · {inf.engagementRate}% eng
                </p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {(inf.platforms || []).map((p, idx) => (
                    <span key={`${p.network}-${idx}`} className="rounded-full bg-[var(--app-soft)] px-2 py-0.5 text-[10px] font-medium capitalize">
                      {p.network} @{p.handle}
                    </span>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCollab((c) => ({ ...c, influencerId: inf.id }))
                    setTab("requests")
                  }}
                  className="mt-3 h-8 rounded-lg border border-[color:var(--app-border)] px-2.5 text-[11px] font-medium"
                >
                  Start collaboration
                </button>
              </CrmPanel>
            ))}
            {influencers.length === 0 ? (
              <CrmPanel tint="glass" className="p-6 text-center text-[13px] text-[color:var(--app-muted)] sm:col-span-2">
                No influencers yet. Add one in Database.
              </CrmPanel>
            ) : null}
          </div>
        </div>
      ) : null}

      {!loading && tab === "social" ? (
        <CrmPanel tint="glass" className="overflow-hidden p-0">
          <ul className="divide-y divide-[color:var(--app-border)]">
            {influencers.flatMap((inf) =>
              (inf.platforms?.length ? inf.platforms : [{ network: "—", handle: "none", followers: 0 }]).map((p, idx) => (
                <li key={`${inf.id}-${idx}`} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div>
                    <p className="text-[13px] font-medium">{inf.name}</p>
                    <p className="text-[11px] capitalize text-[color:var(--app-muted)]">
                      {p.network} · @{p.handle || "—"}
                    </p>
                  </div>
                  <span className="text-[11px] tabular-nums text-[color:var(--app-muted)]">
                    {(p.followers || inf.followers || 0).toLocaleString("en-IN")} followers
                  </span>
                </li>
              )),
            )}
          </ul>
        </CrmPanel>
      ) : null}

      {!loading && (tab === "requests" || tab === "contracts" || tab === "deliverables") ? (
        <div className="space-y-3">
          {tab === "requests" ? (
            <CrmPanel tint="dark" className="p-4">
              <h3 className="text-sm font-semibold">Send collaboration invitation</h3>
              <form onSubmit={onCreateCollab} className="mt-3 grid gap-2 sm:grid-cols-2">
                <select
                  required
                  value={collab.influencerId}
                  onChange={(e) => setCollab((c) => ({ ...c, influencerId: e.target.value }))}
                  className={fieldClass}
                >
                  <option value="">Select influencer</option>
                  {influencers.map((inf) => (
                    <option key={inf.id} value={inf.id}>{inf.name}</option>
                  ))}
                </select>
                <input
                  required
                  value={collab.campaignName}
                  onChange={(e) => setCollab((c) => ({ ...c, campaignName: e.target.value }))}
                  placeholder="Campaign name e.g. Summer Collection Launch"
                  className={fieldClass}
                />
                <input
                  required
                  value={collab.deliverables}
                  onChange={(e) => setCollab((c) => ({ ...c, deliverables: e.target.value }))}
                  placeholder="Deliverables e.g. 2 Reels + 3 Stories"
                  className={fieldClass}
                />
                <input
                  value={collab.paymentInr}
                  onChange={(e) => setCollab((c) => ({ ...c, paymentInr: e.target.value }))}
                  placeholder="Payment ₹"
                  className={fieldClass}
                />
                <textarea
                  value={collab.notes}
                  onChange={(e) => setCollab((c) => ({ ...c, notes: e.target.value }))}
                  placeholder="Brief / contract notes"
                  rows={2}
                  className={cn(fieldClass, "resize-y sm:col-span-2")}
                />
                <button type="submit" disabled={busy || !collab.influencerId} className="h-10 rounded-xl bg-[#f04420] text-[12px] font-semibold text-white disabled:opacity-60 sm:col-span-2">
                  Create request (Negotiation)
                </button>
              </form>
            </CrmPanel>
          ) : null}

          <CrmPanel tint="glass" className="overflow-hidden p-0">
            <ul className="divide-y divide-[color:var(--app-border)]">
              {collaborations
                .filter((c) => {
                  if (tab === "requests") return c.status === "negotiation"
                  if (tab === "contracts") return ["negotiation", "confirmed"].includes(c.status)
                  return ["confirmed", "content_pending", "published", "payment_completed"].includes(c.status)
                })
                .map((c) => (
                  <li key={c.id} className="px-4 py-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-[13px] font-semibold">{c.campaignName}</p>
                        <p className="text-[12px] text-[color:var(--app-muted)]">
                          Influencer: {c.influencerName || c.influencerId}
                        </p>
                        <p className="mt-1 text-[12px]">
                          {tab === "deliverables" ? (
                            <>Deliverables: {c.deliverables || "—"}</>
                          ) : (
                            <>
                              {c.deliverables || "—"} · {inr(c.paymentInr)}
                            </>
                          )}
                        </p>
                      </div>
                      <select
                        value={c.status}
                        disabled={busy}
                        onChange={(e) => void onStatus(c.id, e.target.value)}
                        className="rounded-lg border border-[color:var(--app-border)] bg-[var(--app-input)] px-2 py-1.5 text-[11px]"
                      >
                        {COLLAB_FLOW.map((s) => (
                          <option key={s} value={s}>{s.replaceAll("_", " ")}</option>
                        ))}
                        <option value="cancelled">cancelled</option>
                      </select>
                    </div>
                  </li>
                ))}
              {collaborations.length === 0 ? (
                <li className="px-4 py-8 text-center text-[13px] text-[color:var(--app-muted)]">
                  No collaborations yet.
                </li>
              ) : null}
            </ul>
          </CrmPanel>
        </div>
      ) : null}

      {!loading && tab === "performance" ? (
        <CrmPanel tint="dark" className="p-4">
          <h3 className="text-sm font-semibold">Engagement & results</h3>
          <ul className="mt-3 space-y-2">
            {collaborations
              .filter((c) => ["published", "payment_completed"].includes(c.status))
              .map((c) => (
                <li key={c.id} className="rounded-xl bg-[var(--app-soft)] px-3 py-2 text-[12px]">
                  <span className="font-medium">{c.campaignName}</span> · {c.influencerName} · {inr(c.paymentInr)} ·{" "}
                  {c.status.replaceAll("_", " ")}
                </li>
              ))}
            {collaborations.filter((c) => ["published", "payment_completed"].includes(c.status)).length === 0 ? (
              <li className="text-[12px] text-[color:var(--app-muted)]">No published collaborations yet.</li>
            ) : null}
          </ul>
        </CrmPanel>
      ) : null}
    </div>
  )
}
