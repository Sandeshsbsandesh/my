import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react"
import { useSearchParams } from "react-router-dom"
import {
  Check,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  Mail,
  Pencil,
  Plus,
  Search,
  SkipForward,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react"
import { AppLoader } from "../components/app/AppLoader"
import { CrmPanel, CrmStage } from "../components/crm/CrmChrome"
import { AgentFlowStrip } from "../components/crm/AgentFlowStrip"
import { NewSequenceModal } from "../components/crm/sequence/NewSequenceModal"
import { SequenceBuilder } from "../components/crm/sequence/SequenceBuilder"
import { SalesAgentShell, type SalesNav } from "../components/crm/SalesAgentShell"
import { Seo } from "../components/Seo"
import { cn } from "../lib/cn"
import { blankGraph, normalizeGraph, type SequenceGraph } from "../lib/sequence-graph"
import {
  getStoredUser,
  inviteUser,
  listOrgMembers,
  removeOrgMember,
  resendInvite,
  updateOrgMember,
  type OrgMember,
} from "../lib/auth-client"
import { getActiveWorkspace, WORKSPACE_CHANGE_EVENT } from "../lib/workspaces"

const SALES_NAV: SalesNav[] = [
  "leads",
  "sequences",
  "replies",
  "pipeline",
  "analytics",
  "today",
  "approvals",
  "calendar",
  "users",
  "settings",
]

const PIPELINE_STAGES = [
  "new_lead",
  "contacted",
  "interested",
  "demo_scheduled",
  "proposal_sent",
  "negotiation",
  "won",
  "lost",
] as const

function parseSalesNav(value: string | null): SalesNav | null {
  if (!value) return null
  if (value === "jobs" || value === "inbox") return "replies"
  return SALES_NAV.includes(value as SalesNav) ? (value as SalesNav) : null
}

type SeqStep = {
  id?: string
  step_order: number
  delay_days: number
  prompt_key: string
  action_type?: string
  label?: string | null
}

type SequenceRow = {
  id: string
  name: string
  description?: string | null
  template_key?: string | null
  is_default?: boolean
  step_count?: number
}

type Overview = {
  org: { id: string; name: string; slug: string }
  sequence: SequenceRow
  steps: SeqStep[]
  sequences?: SequenceRow[]
  metrics: {
    total_leads: number
    converted_leads: number
    active_followups: number
    meetings_scheduled: number
    emails_logged: number
    due_now: number
  }
  stages: Array<{ stage: string; count: number }>
}

type Lead = {
  id: string
  organisation_name: string
  category: string | null
  source: string | null
  source_channel?: string | null
  source_detail?: string | null
  notes?: string | null
  assigned_user_id?: string | null
  assigned_name?: string | null
  assigned_email?: string | null
  stage: string
  contact_name: string | null
  contact_email: string | null
  next_job: {
    id: string
    scheduled_at: string
    status: string
    prompt_key: string | null
  } | null
}

const LEAD_SOURCES = [
  { value: "manual", label: "Manual / referral" },
  { value: "website_form", label: "Website form" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "instagram", label: "Instagram" },
  { value: "meta_ads", label: "Meta ads" },
  { value: "indiamart", label: "IndiaMART" },
  { value: "justdial", label: "Justdial" },
  { value: "call", label: "Phone call" },
  { value: "event", label: "Event / meetup" },
  { value: "other", label: "Other" },
] as const

type Job = {
  id: string
  status: string
  scheduled_at: string
  organisation_name: string
  contact_name: string | null
  contact_email: string | null
  prompt_key: string | null
  delay_days: number | null
  last_error: string | null
}

type Activity = {
  id: string
  activity_type: string
  summary: string | null
  created_at: string
  organisation_name: string
  contact_name: string | null
}

type Occasion = {
  date: string
  name: string
  kind: "festival" | "occasion" | string
  source?: string
  tip?: string
}

type IntegrationCard = {
  provider: string
  name: string
  group: string
  description: string
  oauth: boolean
  phase: number
  status: string
  connected: boolean
  isStub?: boolean
  connectMode?: string | null
  hasSchema?: boolean
  accountName: string | null
  lastSyncAt: string | null
  reconnectMessage: string | null
  lastError: string | null
}

type ConnectField = {
  key: string
  label: string
  type: "text" | "password" | "select"
  required?: boolean
  placeholder?: string
  options?: Array<{ value: string; label: string }>
}

type ConnectSchema = {
  provider: string
  name: string
  description: string
  docs: string
  fields: ConnectField[]
}

type AuditLog = {
  id: string
  actor_type: string
  action: string
  channel: string | null
  summary: string
  created_at: string
}

type WaTemplate = {
  id: string
  name: string
  language: string
  category: string
  body_text: string
  meta_status: string
}

type FormEndpoint = {
  id: string
  name: string
  public_key: string
  default_source: string
  is_active: boolean
}

type SocialPost = {
  id: string
  provider: string
  post_type: string
  caption: string
  status: string
  scheduled_at: string | null
  created_at: string
}

type InboxMessage = {
  id: string
  channel: string
  direction: string
  status: string
  body_text: string | null
  template_name: string | null
  organisation_name: string | null
  contact_name: string | null
  created_at: string
}

const emptyForm = {
  organisationName: "",
  contactName: "",
  email: "",
  phone: "",
  category: "NGO",
  source: "manual",
  sourceChannel: "manual",
  sourceDetail: "",
  assignedUserId: "",
  notes: "",
  utmSource: "",
  utmCampaign: "",
  optedInWhatsapp: false,
  sequenceId: "",
}

const fieldClass =
  "mt-1 w-full rounded-xl border border-[color:var(--app-border)] bg-[var(--app-input)] px-3 py-2.5 text-sm text-[var(--app-ink)] outline-none placeholder:text-[color:var(--app-faint)] focus:border-[#f04420]/60"

function apiUrl(path: string) {
  return new URL(path, `${window.location.origin}${import.meta.env.BASE_URL}`).toString()
}

function orgPath(path: string, extraParams: Record<string, string> = {}) {
  const ws = getActiveWorkspace()
  const [base, existing = ""] = path.split("?")
  const params = new URLSearchParams(existing)
  params.set("org", ws.slug)
  if (ws.name) params.set("orgName", ws.name)
  for (const [key, value] of Object.entries(extraParams)) {
    if (value != null && value !== "") params.set(key, value)
  }
  const q = params.toString()
  return q ? `${base}?${q}` : base
}

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const { authHeaders, clearSession } = await import("../lib/auth-client")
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
    const next = `${window.location.pathname}${window.location.search}`
    window.location.assign(`/login?next=${encodeURIComponent(next)}`)
    throw new Error("Unauthorized")
  }
  const payload = (await response.json().catch(() => null)) as T & { ok?: boolean; error?: string }
  if (!response.ok || (payload && "ok" in payload && payload.ok === false)) {
    throw new Error((payload as { error?: string })?.error || `Request failed (${response.status})`)
  }
  return payload
}

function fmtWhen(value: string) {
  try {
    return new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })
  } catch {
    return value
  }
}

function greeting() {
  const h = new Date().getHours()
  if (h < 12) return "Good morning"
  if (h < 17) return "Good afternoon"
  return "Good evening"
}

function todayLabel() {
  return new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
  })
}

function initials(name: string | null | undefined) {
  const parts = String(name || "?").trim().split(/\s+/)
  return ((parts[0]?.[0] || "?") + (parts[1]?.[0] || "")).toUpperCase()
}

function draftCopy(promptKey: string | null, org: string, contact: string) {
  const who = contact || "there"
  const company = org || "your organisation"
  const map: Record<string, { subject: string; body: string; why: string }> = {
    intro: {
      subject: `Helping simplify ${company}'s operations`,
      body: `Hello ${who},\n\nI wanted to introduce how we can support ${company} with simpler day-to-day operations.\n\nWould you be open to a short conversation this week?`,
      why: "New lead — Day 0 introduction is due.",
    },
    demo: {
      subject: `Short product demonstration for ${company}?`,
      body: `Hello ${who},\n\nWould you be available for a short product demonstration this week for ${company}?`,
      why: "Lead is ready for a demo invite based on the sequence.",
    },
    demo_reminder: {
      subject: `Still open for a short demo?`,
      body: `Hello ${who},\n\nJust checking if a short demo still makes sense for ${company}. Happy to work around your schedule.`,
      why: "Demo reminder step is next in the sequence.",
    },
    followup_1: {
      subject: `Following up with ${company}`,
      body: `Hello ${who},\n\nFollowing up on my earlier note for ${company}. Happy to share a quick overview whenever useful.`,
      why: "Scheduled follow-up after the intro email.",
    },
  }
  return (
    map[promptKey || ""] || {
      subject: `Update for ${company}`,
      body: `Hello ${who},\n\nSharing a quick follow-up for ${company}.`,
      why: "Next step in the active follow-up sequence.",
    }
  )
}

function Sparkline() {
  return (
    <svg viewBox="0 0 64 24" className="h-6 w-16 text-[#f04420]" aria-hidden="true">
      <path
        d="M1 18 C10 16, 14 8, 22 10 S34 20, 42 12 S54 4, 63 8"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}

function dayKey(value: Date | string) {
  const d = typeof value === "string" ? new Date(value) : value
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${y}-${m}-${day}`
}

function monthLabel(year: number, month: number) {
  return new Date(year, month, 1).toLocaleDateString("en-IN", { month: "long", year: "numeric" })
}

function buildMonthCells(year: number, month: number) {
  const first = new Date(year, month, 1)
  const startPad = first.getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const cells: Array<{ date: Date | null; key: string }> = []
  for (let i = 0; i < startPad; i += 1) cells.push({ date: null, key: `pad-${i}` })
  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = new Date(year, month, day)
    cells.push({ date, key: dayKey(date) })
  }
  while (cells.length % 7 !== 0) cells.push({ date: null, key: `tail-${cells.length}` })
  return cells
}

export function CrmPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const navFromUrl =
    parseSalesNav(searchParams.get("nav")) || parseSalesNav(searchParams.get("panel")) || "today"
  const [nav, setNavState] = useState<SalesNav>(navFromUrl)

  const setNav = useCallback(
    (next: SalesNav) => {
      setNavState(next)
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev)
          params.delete("panel")
          if (next === "today") params.delete("nav")
          else params.set("nav", next)
          return params
        },
        { replace: true },
      )
    },
    [setSearchParams],
  )

  useEffect(() => {
    setNavState(navFromUrl)
  }, [navFromUrl])
  const [overview, setOverview] = useState<Overview | null>(null)
  const [leads, setLeads] = useState<Lead[]>([])
  const [jobs, setJobs] = useState<Job[]>([])
  const [activities, setActivities] = useState<Activity[]>([])
  const [form, setForm] = useState(emptyForm)
  const [ask, setAsk] = useState("")
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [sendingId, setSendingId] = useState<string | null>(null)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [selectedSequenceId, setSelectedSequenceId] = useState("")
  const [draftName, setDraftName] = useState("")
  const [sequenceLoading, setSequenceLoading] = useState(false)
  const [sequenceGraph, setSequenceGraph] = useState<SequenceGraph>(() => blankGraph())
  const [sequenceSaving, setSequenceSaving] = useState(false)
  const [sequenceTesting, setSequenceTesting] = useState(false)
  const [sequenceTestLog, setSequenceTestLog] = useState<
    Array<{ nodeId: string; type: string; status: string; detail?: string; subject?: string; body?: string }>
  >([])
  const [newSequenceOpen, setNewSequenceOpen] = useState(false)
  const [sequenceTemplates, setSequenceTemplates] = useState<
    Array<{ key: string; name: string; description?: string; stepCount?: number }>
  >([])
  const [calCursor, setCalCursor] = useState(() => {
    const now = new Date()
    return { year: now.getFullYear(), month: now.getMonth() }
  })
  const [selectedDay, setSelectedDay] = useState(() => dayKey(new Date()))
  const [occasions, setOccasions] = useState<Occasion[]>([])
  const [occasionsLoading, setOccasionsLoading] = useState(false)
  const [occasionsWarning, setOccasionsWarning] = useState("")
  const [integrations, setIntegrations] = useState<IntegrationCard[]>([])
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([])
  const [integrationsLoading, setIntegrationsLoading] = useState(false)
  const [integrationBusy, setIntegrationBusy] = useState<string | null>(null)
  const [settingsTab, setSettingsTab] = useState<
    "integrations" | "audit" | "whatsapp" | "forms" | "social" | "google"
  >("integrations")
  const [waTemplates, setWaTemplates] = useState<WaTemplate[]>([])
  const [formEndpoints, setFormEndpoints] = useState<FormEndpoint[]>([])
  const [socialPosts, setSocialPosts] = useState<SocialPost[]>([])
  const [inboxMessages, setInboxMessages] = useState<InboxMessage[]>([])
  const [googleInsights, setGoogleInsights] = useState<{
    connections: Array<{ provider: string; status: string; account_name: string | null }>
    insights: Array<{ provider: string; metric_key: string; payload: Record<string, unknown>; fetched_at: string }>
    note?: string
  } | null>(null)
  const [socialCaption, setSocialCaption] = useState("")
  const [waDraft, setWaDraft] = useState({ name: "", bodyText: "", category: "MARKETING" })
  const [connectOpen, setConnectOpen] = useState(false)
  const [connectSchema, setConnectSchema] = useState<ConnectSchema | null>(null)
  const [connectValues, setConnectValues] = useState<Record<string, string>>({})
  const [connectError, setConnectError] = useState("")
  const [members, setMembers] = useState<OrgMember[]>([])
  const [membersLoading, setMembersLoading] = useState(false)
  const [inviteEmail, setInviteEmail] = useState("")
  const [inviteName, setInviteName] = useState("")
  const [inviteBusy, setInviteBusy] = useState(false)
  const [inviteResult, setInviteResult] = useState<{
    password: string
    loginUrl: string
    mailed: boolean
  } | null>(null)
  const [memberBusyId, setMemberBusyId] = useState<string | null>(null)
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null)
  const [editName, setEditName] = useState("")
  const [editRole, setEditRole] = useState("member")
  const authUser = getStoredUser()

  const refresh = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      const [overviewRes, leadsRes, jobsRes, activityRes] = await Promise.all([
        api<{ ok: true } & Overview>(orgPath("/api/crm/overview")),
        api<{ ok: true; leads: Lead[] }>(orgPath("/api/crm/leads")),
        api<{ ok: true; jobs: Job[] }>(orgPath("/api/crm/jobs", { status: "pending" })),
        api<{ ok: true; activities: Activity[] }>(orgPath("/api/crm/activity", { limit: "20" })),
      ])
      setOverview(overviewRes)
      setLeads(leadsRes.leads)
      setJobs(jobsRes.jobs)
      setActivities(activityRes.activities)
      setForm((c) => ({ ...c, sequenceId: c.sequenceId || overviewRes.sequence.id }))
      setSelectedSequenceId((c) => c || overviewRes.sequence.id)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  useEffect(() => {
    function onWorkspaceChange() {
      setOverview(null)
      setLeads([])
      setJobs([])
      setActivities([])
      setSelectedSequenceId("")
      setIntegrations([])
      setAuditLogs([])
      setWaTemplates([])
      setFormEndpoints([])
      setSocialPosts([])
      setInboxMessages([])
      setGoogleInsights(null)
      setNotice("")
      setError("")
      void refresh()
    }
    window.addEventListener(WORKSPACE_CHANGE_EVENT, onWorkspaceChange)
    return () => window.removeEventListener(WORKSPACE_CHANGE_EVENT, onWorkspaceChange)
  }, [refresh])

  useEffect(() => {
    if (nav !== "sequences" || !selectedSequenceId) return
    let cancelled = false
    setSequenceLoading(true)
    setSequenceTestLog([])
    void api<{
      ok: true
      sequence: SequenceRow
      steps: SeqStep[]
      graph: SequenceGraph
    }>(orgPath(`/api/crm/sequences?id=${selectedSequenceId}`, { action: "graph" }))
      .then((detail) => {
        if (cancelled) return
        setDraftName(detail.sequence.name)
        setSequenceGraph(
          normalizeGraph(
            detail.graph,
            (detail.steps || []).map((s) => ({
              delay_days: s.delay_days,
              prompt_key: s.prompt_key,
              label: s.label,
              action_type: s.action_type,
            })),
          ),
        )
      })
      .catch((err) => {
        if (cancelled) return
        setError(err instanceof Error ? err.message : "Could not load sequence")
        setSequenceGraph(blankGraph())
      })
      .finally(() => {
        if (!cancelled) setSequenceLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [nav, selectedSequenceId])

  useEffect(() => {
    if (nav !== "sequences") return
    void api<{
      ok: true
      templates?: Array<{ key: string; name: string; description?: string; stepCount?: number }>
      sequences?: SequenceRow[]
    }>(orgPath("/api/crm/sequences")).then((data) => {
      setSequenceTemplates(data.templates || [])
      if (!selectedSequenceId && data.sequences?.[0]?.id) setSelectedSequenceId(data.sequences[0].id)
    })
  }, [nav, selectedSequenceId])

  async function onSaveSequenceGraph() {
    if (!selectedSequenceId) return
    setSequenceSaving(true)
    setError("")
    try {
      await api(orgPath(`/api/crm/sequences?id=${selectedSequenceId}`, { action: "graph" }), {
        method: "POST",
        body: JSON.stringify({ name: draftName || sequenceGraph.rules.entryCriteria || "Sequence", graph: sequenceGraph }),
      })
      setNotice("Sequence workflow saved")
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save sequence")
    } finally {
      setSequenceSaving(false)
    }
  }

  async function onTestSequenceRun() {
    if (!selectedSequenceId) return
    setSequenceTesting(true)
    setError("")
    try {
      // Persist latest canvas first so test uses current graph
      await api(orgPath(`/api/crm/sequences?id=${selectedSequenceId}`, { action: "graph" }), {
        method: "POST",
        body: JSON.stringify({ name: draftName, graph: sequenceGraph }),
      })
      const result = await api<{
        ok: true
        logs: Array<{ nodeId: string; type: string; status: string; detail?: string; subject?: string; body?: string }>
      }>(orgPath(`/api/crm/sequences?id=${selectedSequenceId}`, { action: "test-run" }), {
        method: "POST",
        body: JSON.stringify({ lead: { name: "Alex", organisation_name: "Acme Org", contact_email: "alex@acme.org" } }),
      })
      setSequenceTestLog(result.logs || [])
      setNotice(`Test run complete — ${result.logs?.length || 0} steps (nothing sent)`)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Test run failed")
    } finally {
      setSequenceTesting(false)
    }
  }

  async function onCreateSequence(payload: {
    mode: "blank" | "template" | "ai"
    name: string
    templateKey?: string
    prompt?: string
  }) {
    setError("")
    try {
      const created = await api<{ ok: true; sequence: SequenceRow; graph: SequenceGraph }>(
        orgPath("/api/crm/sequences", { action: "create" }),
        { method: "POST", body: JSON.stringify(payload) },
      )
      setNewSequenceOpen(false)
      setSelectedSequenceId(created.sequence.id)
      setDraftName(created.sequence.name)
      setSequenceGraph(normalizeGraph(created.graph))
      setNotice(`Created “${created.sequence.name}”`)
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create sequence")
    }
  }

  async function onDuplicateSequence() {
    if (!selectedSequenceId) return
    try {
      const created = await api<{ ok: true; sequence: SequenceRow; graph: SequenceGraph }>(
        orgPath(`/api/crm/sequences?id=${selectedSequenceId}`, { action: "duplicate" }),
        { method: "POST", body: "{}" },
      )
      setSelectedSequenceId(created.sequence.id)
      setDraftName(created.sequence.name)
      setSequenceGraph(normalizeGraph(created.graph))
      setNotice(`Duplicated as “${created.sequence.name}”`)
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not duplicate")
    }
  }

  async function onDeleteSequence() {
    if (!selectedSequenceId) return
    try {
      await api(orgPath(`/api/crm/sequences?id=${selectedSequenceId}`, { action: "delete" }), {
        method: "POST",
        body: "{}",
      })
      setSelectedSequenceId("")
      setSequenceGraph(blankGraph())
      setNotice("Sequence archived")
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete sequence")
    }
  }

  useEffect(() => {
    if (nav !== "calendar") return
    let cancelled = false
    setOccasionsLoading(true)
    void api<{ ok: true; occasions: Occasion[]; warning?: string | null }>(
      `/api/crm/occasions?year=${calCursor.year}&country=IN&region=KA`,
    )
      .then((data) => {
        if (cancelled) return
        setOccasions(data.occasions || [])
        setOccasionsWarning(data.warning || "")
      })
      .catch((err) => {
        if (cancelled) return
        setOccasions([])
        setOccasionsWarning(err instanceof Error ? err.message : "Could not load festivals")
      })
      .finally(() => {
        if (!cancelled) setOccasionsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [nav, calCursor.year])

  const refreshIntegrations = useCallback(async () => {
    setIntegrationsLoading(true)
    try {
      const [list, audit] = await Promise.all([
        api<{ ok: true; integrations: IntegrationCard[] }>(orgPath("/api/crm/integrations")),
        api<{ ok: true; logs: AuditLog[] }>(orgPath("/api/crm/integrations", { action: "audit", limit: "30" })),
      ])
      setIntegrations(list.integrations || [])
      setAuditLogs(audit.logs || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load integrations")
    } finally {
      setIntegrationsLoading(false)
    }
  }, [])

  const refreshChannels = useCallback(async () => {
    try {
      const [wa, forms, social, google, inbox] = await Promise.all([
        api<{ ok: true; templates: WaTemplate[] }>(orgPath("/api/crm/whatsapp")),
        api<{ ok: true; forms: FormEndpoint[] }>(orgPath("/api/crm/forms")),
        api<{ ok: true; posts: SocialPost[] }>(orgPath("/api/crm/social")),
        api<{
          ok: true
          connections: Array<{ provider: string; status: string; account_name: string | null }>
          insights: Array<{ provider: string; metric_key: string; payload: Record<string, unknown>; fetched_at: string }>
          note?: string
        }>(orgPath("/api/crm/google")),
        api<{ ok: true; messages: InboxMessage[] }>(orgPath("/api/crm/whatsapp", { action: "inbox" })),
      ])
      setWaTemplates(wa.templates || [])
      setFormEndpoints(forms.forms || [])
      setSocialPosts(social.posts || [])
      setGoogleInsights({ connections: google.connections || [], insights: google.insights || [], note: google.note })
      setInboxMessages(inbox.messages || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load channels")
    }
  }, [])

  useEffect(() => {
    if (nav !== "settings" && nav !== "replies" && nav !== "analytics") return
    if (nav === "settings") void refreshIntegrations()
    void refreshChannels()
  }, [nav, refreshIntegrations, refreshChannels])

  const refreshMembers = useCallback(async () => {
    setMembersLoading(true)
    setError("")
    try {
      const ws = getActiveWorkspace()
      const data = await listOrgMembers(ws.slug)
      setMembers(data.members)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load users")
      setMembers([])
    } finally {
      setMembersLoading(false)
    }
  }, [])

  useEffect(() => {
    if (nav !== "users" && nav !== "leads") return
    void refreshMembers()
  }, [nav, refreshMembers])

  async function onInviteMember(event: FormEvent) {
    event.preventDefault()
    setInviteBusy(true)
    setError("")
    setInviteResult(null)
    setNotice("")
    try {
      const ws = getActiveWorkspace()
      const payload = await inviteUser({
        email: inviteEmail,
        name: inviteName,
        workspaceSlug: ws.slug,
        role: "member",
      })
      setInviteResult({
        password: payload.credentials.password,
        loginUrl: payload.credentials.loginUrl,
        mailed: payload.mailed,
      })
      setInviteEmail("")
      setInviteName("")
      setNotice(payload.message || "Invite sent")
      await refreshMembers()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invite failed")
    } finally {
      setInviteBusy(false)
    }
  }

  function startEditMember(member: OrgMember) {
    setEditingMemberId(member.id)
    setEditName(member.name || "")
    setEditRole(member.role || "member")
    setError("")
  }

  async function onSaveMember(memberId: string) {
    setMemberBusyId(memberId)
    setError("")
    setNotice("")
    try {
      const ws = getActiveWorkspace()
      await updateOrgMember({
        userId: memberId,
        workspaceSlug: ws.slug,
        name: editName,
        role: editRole,
      })
      setEditingMemberId(null)
      setNotice("Member updated")
      await refreshMembers()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed")
    } finally {
      setMemberBusyId(null)
    }
  }

  async function onResendMember(member: OrgMember) {
    setMemberBusyId(member.id)
    setError("")
    setInviteResult(null)
    setNotice("")
    try {
      const ws = getActiveWorkspace()
      const payload = await resendInvite({
        email: member.email,
        name: member.name,
        workspaceSlug: ws.slug,
        role: member.role || "member",
      })
      setInviteResult({
        password: payload.credentials.password,
        loginUrl: payload.credentials.loginUrl,
        mailed: payload.mailed,
      })
      setNotice(payload.message || "Invite resent")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Resend failed")
    } finally {
      setMemberBusyId(null)
    }
  }

  async function onDeleteMember(member: OrgMember) {
    if (!window.confirm(`Remove ${member.name || member.email} from this workspace?`)) return
    setMemberBusyId(member.id)
    setError("")
    setNotice("")
    try {
      const ws = getActiveWorkspace()
      await removeOrgMember({ userId: member.id, workspaceSlug: ws.slug })
      if (editingMemberId === member.id) setEditingMemberId(null)
      setNotice("Member removed")
      await refreshMembers()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Remove failed")
    } finally {
      setMemberBusyId(null)
    }
  }

  async function openConnectModal(provider: string) {
    setIntegrationBusy(provider)
    setConnectError("")
    setError("")
    try {
      const data = await api<{ ok: true; schema: ConnectSchema }>(
        orgPath(`/api/crm/integrations?provider=${provider}&action=schema`),
      )
      const initial: Record<string, string> = {}
      for (const field of data.schema.fields) {
        initial[field.key] = field.type === "select" ? field.options?.[0]?.value || "" : ""
      }
      setConnectSchema(data.schema)
      setConnectValues(initial)
      setConnectOpen(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load connect form")
    } finally {
      setIntegrationBusy(null)
    }
  }

  async function submitConnectForm(event: FormEvent) {
    event.preventDefault()
    if (!connectSchema) return
    setIntegrationBusy(connectSchema.provider)
    setConnectError("")
    setNotice("")
    try {
      for (const field of connectSchema.fields) {
        if (field.required && !String(connectValues[field.key] || "").trim()) {
          throw new Error(`${field.label} is required`)
        }
      }
      await api(orgPath(`/api/crm/integrations?provider=${connectSchema.provider}`), {
        method: "POST",
        body: JSON.stringify({ credentials: connectValues }),
      })
      setNotice(`${connectSchema.name} connected after credential check.`)
      setConnectOpen(false)
      setConnectSchema(null)
      await refreshIntegrations()
    } catch (err) {
      setConnectError(err instanceof Error ? err.message : "Connect failed")
    } finally {
      setIntegrationBusy(null)
    }
  }

  async function onDisconnectIntegration(provider: string, name: string) {
    setIntegrationBusy(provider)
    setError("")
    setNotice("")
    try {
      await api(orgPath(`/api/crm/integrations?provider=${provider}&action=disconnect`), {
        method: "POST",
        body: "{}",
      })
      setNotice(`${name} disconnected.`)
      await refreshIntegrations()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Disconnect failed")
    } finally {
      setIntegrationBusy(null)
    }
  }

  const metrics = overview?.metrics
  const dueJobs = useMemo(
    () => [...jobs].sort((a, b) => +new Date(a.scheduled_at) - +new Date(b.scheduled_at)).slice(0, 3),
    [jobs],
  )

  const funnel = useMemo(() => {
    const steps = overview?.steps || []
    return steps.map((step) => ({
      ...step,
      count: jobs.filter((j) => j.prompt_key === step.prompt_key).length,
    }))
  }, [overview?.steps, jobs])

  const emailsSent = activities.filter((a) => a.activity_type === "email_sent")

  const jobsByDay = useMemo(() => {
    const map = new Map<string, Job[]>()
    for (const job of jobs) {
      const key = dayKey(job.scheduled_at)
      const list = map.get(key) || []
      list.push(job)
      map.set(key, list)
    }
    for (const list of map.values()) {
      list.sort((a, b) => +new Date(a.scheduled_at) - +new Date(b.scheduled_at))
    }
    return map
  }, [jobs])

  const occasionsByDay = useMemo(() => {
    const map = new Map<string, Occasion[]>()
    for (const item of occasions) {
      const list = map.get(item.date) || []
      list.push(item)
      map.set(item.date, list)
    }
    return map
  }, [occasions])

  const calendarCells = useMemo(
    () => buildMonthCells(calCursor.year, calCursor.month),
    [calCursor.year, calCursor.month],
  )

  const monthOccasions = useMemo(() => {
    const prefix = `${calCursor.year}-${String(calCursor.month + 1).padStart(2, "0")}`
    return occasions.filter((item) => item.date.startsWith(prefix))
  }, [occasions, calCursor.year, calCursor.month])

  const selectedJobs = jobsByDay.get(selectedDay) || []
  const selectedOccasions = occasionsByDay.get(selectedDay) || []
  const todayKey = dayKey(new Date())

  async function onCreateLead(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setError("")
    setNotice("")
    try {
      const result = await api<{ ok: true; lead: { id: string }; jobsScheduled: number }>(
        orgPath("/api/crm/leads"),
        {
          method: "POST",
          body: JSON.stringify({
            ...form,
            sequenceId: form.sequenceId || overview?.sequence.id,
            sourceChannel: form.sourceChannel || form.source,
            sourceDetail: form.sourceDetail || undefined,
            assignedUserId: form.assignedUserId || undefined,
            notes: form.notes || undefined,
            optedInWhatsapp: form.optedInWhatsapp,
            utmSource: form.utmSource || undefined,
            utmCampaign: form.utmCampaign || undefined,
          }),
        },
      )
      setForm({ ...emptyForm, sequenceId: form.sequenceId || overview?.sequence.id || "" })
      setNotice(`Lead saved. ${result.jobsScheduled} follow-ups scheduled — approve a draft or send now.`)
      setNav("today")
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create lead")
    } finally {
      setSaving(false)
    }
  }

  async function onApproveSend(leadId: string | null, jobId?: string) {
    setSendingId(jobId || leadId || "all")
    setError("")
    setNotice("")
    try {
      const result = await api<{
        ok: true
        sent: number
        failed: number
        jobs: Array<{ to?: string; subject?: string; status: string; error?: string }>
      }>("/api/crm/send-now", {
        method: "POST",
        body: JSON.stringify({
          leadId: leadId || undefined,
          limit: 10,
          org: getActiveWorkspace().slug,
        }),
      })
      if (result.sent > 0) {
        const first = result.jobs.find((j) => j.status === "completed")
        setNotice(
          first?.to
            ? `Sent to ${first.to}${first.subject ? ` — “${first.subject}”` : ""}`
            : `Sent ${result.sent} email(s)`,
        )
      } else if (result.failed > 0) {
        setError(result.jobs.find((j) => j.error)?.error || "Send failed")
      } else {
        setNotice("Nothing due to send right now.")
      }
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Send failed")
    } finally {
      setSendingId(null)
    }
  }

  async function onSetDefault(id: string) {
    await api(orgPath(`/api/crm/sequences?id=${id}&action=default`), { method: "POST", body: "{}" })
    setSelectedSequenceId(id)
    setNotice("Default sequence updated.")
    await refresh()
  }

  const briefingBits = [
    metrics?.due_now ? `${metrics.due_now} follow-up${metrics.due_now === 1 ? "" : "s"} due now` : null,
    dueJobs[0]
      ? `${dueJobs[0].contact_name || dueJobs[0].organisation_name} is next (${dueJobs[0].prompt_key})`
      : null,
    emailsSent[0] ? `Last sent: ${emailsSent[0].summary}` : null,
  ].filter(Boolean)

  return (
    <div>
      <Seo title="Zebriyo Sales Agent" description="AI sales agent today dashboard" path="/crm" index={false} />
      <SalesAgentShell
        active={nav}
        onNavigate={setNav}
        badges={{
          leads: metrics?.total_leads ?? leads.length,
          sequences: overview?.sequences?.length ?? 0,
          replies: inboxMessages.length,
          pipeline: metrics?.active_followups ?? 0,
          approvals: dueJobs.length,
        }}
        sentToday={metrics?.emails_logged ?? 0}
        sendCap={100}
      >
        <div className="mb-3 space-y-2.5">
          <AgentFlowStrip
            active={nav}
            onNavigate={setNav}
            counts={{
              leads: metrics?.total_leads ?? leads.length,
              sequences: overview?.sequences?.length ?? 0,
              replies: inboxMessages.length,
              pipeline: metrics?.active_followups ?? 0,
              analytics: metrics?.emails_logged ?? 0,
            }}
            compact={nav === "sequences"}
          />
          <label className="flex items-center gap-2 rounded-2xl bg-[var(--app-input)] px-3.5 py-2.5">
            <Search className="size-3.5 text-[color:var(--app-faint)]" />
            <input
              value={ask}
              onChange={(e) => setAsk(e.target.value)}
              placeholder="Ask the agent: which NGOs haven't replied in 10 days?"
              className="w-full bg-transparent text-[13px] text-[var(--app-ink)] outline-none placeholder:text-[color:var(--app-faint)]"
            />
            <Sparkles className="size-3.5 text-[#f04420]" />
          </label>
        </div>

        {error ? (
          <p className="mb-2 rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-2 text-[12px] text-red-200">{error}</p>
        ) : null}
        {notice ? (
          <p className="mb-2 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-3 py-2 text-[12px] text-emerald-200">
            {notice}
          </p>
        ) : null}

        {nav === "today" ? (
          <CrmStage className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h1 className="text-xl font-semibold tracking-tight text-[var(--app-ink)]">{greeting()}</h1>
                <p className="text-[12px] text-[color:var(--app-muted)]">
                  {todayLabel()}
                  {metrics?.emails_logged
                    ? ` · ${metrics.emails_logged} message${metrics.emails_logged === 1 ? "" : "s"} sent`
                    : " · Add a lead to start"}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setNav("leads")}
                  className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-[color:var(--app-border)] bg-[var(--app-soft)] px-3 text-[12px] font-medium text-[var(--app-ink)] hover:bg-[var(--app-soft-2)]"
                >
                  <Upload className="size-3.5" />
                  Import
                </button>
                <button
                  type="button"
                  onClick={() => setNav("sequences")}
                  className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-[#f04420] px-3 text-[12px] font-medium text-white"
                >
                  <Plus className="size-3.5" />
                  Sequence
                </button>
              </div>
            </div>

            <CrmPanel tint="dark" className="px-3.5 py-2.5" delay={0.02}>
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="grid size-7 place-items-center rounded-lg bg-[#f04420] text-white">
                  <Sparkles className="size-3.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] font-medium">
                    Agent briefing
                    <span className="ml-2 font-normal text-[color:var(--app-muted)]">
                      {loading
                        ? "Loading…"
                        : briefingBits.length
                          ? briefingBits.join(" · ")
                          : "No urgent work yet. Add a lead, then approve a draft."}
                    </span>
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setNav("approvals")}
                    className="rounded-md bg-[var(--app-soft-2)] px-2 py-1 text-[11px] hover:bg-white/15"
                  >
                    {dueJobs.length} draft{dueJobs.length === 1 ? "" : "s"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setNav("replies")}
                    className="rounded-md bg-[var(--app-soft-2)] px-2 py-1 text-[11px] hover:bg-white/15"
                  >
                    Replies
                  </button>
                  <button
                    type="button"
                    onClick={() => setNav("leads")}
                    className="rounded-md bg-[var(--app-soft-2)] px-2 py-1 text-[11px] hover:bg-white/15"
                  >
                    Leads
                  </button>
                </div>
              </div>
            </CrmPanel>

            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
              {(
                [
                  ["Total leads", metrics?.total_leads ?? 0, `${leads.length} loaded`],
                  ["In follow-up", metrics?.active_followups ?? 0, `${metrics?.due_now ?? 0} due`],
                  ["Emails sent", metrics?.emails_logged ?? 0, "via SMTP"],
                  ["Meetings", metrics?.meetings_scheduled ?? 0, "demo"],
                ] as const
              ).map(([label, value, sub], index) => (
                <CrmPanel key={label} tint="glass" className="crm-stat px-3 py-2" delay={0.04 + index * 0.04}>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] text-[color:var(--app-muted)]">{label}</p>
                    <Sparkline />
                  </div>
                  <div className="mt-0.5 flex items-baseline gap-2">
                    <p className="text-2xl font-semibold tracking-tight">{loading ? "…" : value}</p>
                    <p className="text-[11px] text-[#f04420]">{sub}</p>
                  </div>
                </CrmPanel>
              ))}
            </div>

            <div className="grid gap-2.5 xl:grid-cols-[1.15fr_0.85fr]">
              <CrmPanel tint="dark" className="p-3" delay={0.12}>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h2 className="text-[13px] font-semibold">Drafts to approve</h2>
                  <button
                    type="button"
                    disabled={!dueJobs.length || Boolean(sendingId)}
                    onClick={() => void onApproveSend(null)}
                    className="rounded-md bg-[#f04420] px-2.5 py-1 text-[11px] font-medium text-white disabled:opacity-40"
                  >
                    {sendingId === "all" ? "Sending…" : `Approve next`}
                  </button>
                </div>
                {dueJobs.length === 0 ? (
                  <p className="py-4 text-[12px] text-[color:var(--app-muted)]">No drafts waiting. Add a lead to schedule follow-ups.</p>
                ) : (
                  <ul className="space-y-2">
                    {dueJobs.map((job) => {
                      const copy = draftCopy(job.prompt_key, job.organisation_name, job.contact_name || "")
                      const lead = leads.find((l) => l.contact_email === job.contact_email)
                      const preview = copy.body.replace(/\n+/g, " ").slice(0, 110)
                      return (
                        <li key={job.id} className="rounded-xl border border-[color:var(--app-border)] p-2.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="text-[13px] font-semibold">{job.contact_name || "Contact"}</p>
                            <span className="text-[11px] text-[color:var(--app-muted)]">· {job.organisation_name}</span>
                            <span className="rounded-full bg-[var(--app-chip)] px-1.5 py-0.5 text-[9px] font-semibold text-[var(--app-chip-ink)]">
                              Day {job.delay_days ?? "—"}
                            </span>
                            <span className="ml-auto text-[10px] text-[color:var(--app-faint)]">{fmtWhen(job.scheduled_at)}</span>
                          </div>
                          <p className="mt-1 text-[12px] font-medium">{copy.subject}</p>
                          <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-[color:var(--app-muted)]">{preview}…</p>
                          <p className="mt-1.5 text-[10px] text-[color:var(--app-muted)]">
                            <span className="font-semibold text-[var(--app-ink)]">Why: </span>
                            {copy.why}
                          </p>
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              disabled={Boolean(sendingId)}
                              onClick={() => void onApproveSend(lead?.id || null, job.id)}
                              className="inline-flex h-7 items-center gap-1 rounded-md bg-[#f04420] px-2.5 text-[11px] font-medium text-white disabled:opacity-50"
                            >
                              {sendingId === (job.id || lead?.id) ? (
                                <LoaderCircle className="size-3 animate-spin" />
                              ) : (
                                <Check className="size-3" />
                              )}
                              Approve
                            </button>
                            <button
                              type="button"
                              className="inline-flex h-7 items-center gap-1 rounded-md border border-[color:var(--app-border)] px-2.5 text-[11px]"
                            >
                              <Pencil className="size-3" />
                              Edit
                            </button>
                            <button
                              type="button"
                              className="inline-flex h-7 items-center gap-1 rounded-md border border-[color:var(--app-border)] px-2.5 text-[11px]"
                            >
                              <SkipForward className="size-3" />
                              Skip
                            </button>
                            <span className="ml-auto inline-flex items-center gap-1 text-[10px] text-[color:var(--app-faint)]">
                              <Mail className="size-3" /> Email
                            </span>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </CrmPanel>

              <CrmPanel tint="dark" className="p-3" delay={0.16}>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h2 className="text-[13px] font-semibold">New replies</h2>
                  <button type="button" className="text-[11px] font-medium text-[#f04420]">
                    Inbox
                  </button>
                </div>
                {emailsSent.length === 0 ? (
                  <p className="py-4 text-[12px] text-[color:var(--app-muted)]">No replies yet. Sent mail shows here for now.</p>
                ) : (
                  <ul className="space-y-2">
                    {emailsSent.slice(0, 4).map((item) => (
                      <li key={item.id} className="crm-chip-3d rounded-xl border border-[color:var(--app-border)] bg-[var(--app-soft)] p-2.5">
                        <div className="flex items-start gap-2">
                          <span className="grid size-7 place-items-center rounded-full bg-[var(--app-chip)] text-[10px] font-semibold text-[var(--app-chip-ink)] ">
                            {initials(item.contact_name || item.organisation_name)}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="text-[12px] font-semibold">{item.organisation_name}</p>
                              <span className="rounded-full bg-emerald-400/15 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-200">
                                Sent
                              </span>
                            </div>
                            <p className="mt-0.5 line-clamp-2 text-[11px] text-[color:var(--app-muted)]">{item.summary}</p>
                            <p className="mt-1 text-[10px] text-[color:var(--app-faint)]">{fmtWhen(item.created_at)}</p>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </CrmPanel>
            </div>

            <CrmPanel tint="dark" className="p-3" delay={0.2}>
              <div className="mb-2 flex items-center justify-between gap-2">
                <h2 className="text-[13px] font-semibold">{overview?.sequence.name || "Sequence"} funnel</h2>
                <button type="button" onClick={() => setNav("sequences")} className="text-[11px] font-medium text-[#f04420]">
                  Edit
                </button>
              </div>
              {funnel.length === 0 ? (
                <p className="py-3 text-[12px] text-[color:var(--app-muted)]">No sequence steps yet.</p>
              ) : (
                <>
                  <div className="crm-funnel-bar flex h-7 overflow-hidden rounded-lg">
                    {funnel.map((step, index) => {
                      const width = Math.max(8, 100 / funnel.length)
                      const shade = 90 - index * 8
                      return (
                        <div
                          key={step.id || step.prompt_key}
                          style={{ width: `${width}%`, background: `hsl(250 55% ${shade}%)` }}
                          className="border-r border-white/30 last:border-0"
                          title={step.label || step.prompt_key}
                        />
                      )
                    })}
                  </div>
                  <div className="mt-3 grid gap-1.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
                    {funnel.map((step) => (
                      <div
                        key={step.id || step.prompt_key}
                        className="crm-chip-3d rounded-lg bg-[var(--app-soft)] px-2 py-1.5 backdrop-blur-sm"
                      >
                        <p className="text-[9px] uppercase tracking-[0.1em] text-[color:var(--app-faint)]">Day {step.delay_days}</p>
                        <p className="mt-0.5 truncate text-[11px] font-semibold">{step.label || step.prompt_key}</p>
                        <p className="text-[10px] text-[#f04420]">{step.count} waiting</p>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </CrmPanel>
          </CrmStage>
        ) : null}

        {nav === "leads" ? (
          <div className="space-y-3">
            <div>
              <h1 className="text-xl font-semibold tracking-tight">Leads</h1>
              <p className="text-[12px] text-[color:var(--app-muted)]">
                Who you’re selling to — enroll them into Sequences next.
              </p>
            </div>
          <div className="grid gap-4 xl:grid-cols-[0.95fr_1.05fr]">
            <CrmPanel tint="dark" className="p-4">
              <h2 className="text-base font-semibold">New lead</h2>
              <p className="mt-1 text-sm text-[color:var(--app-muted)]">
                Capture where they came from, who owns follow-up, and any notes.
              </p>
              <form onSubmit={onCreateLead} className="mt-4 space-y-3">
                {(
                  [
                    ["organisationName", "Organisation", "e.g. Resolve"],
                    ["contactName", "Contact name", "e.g. Sandesh"],
                    ["email", "Email", "name@company.org"],
                    ["phone", "Phone", "Optional"],
                  ] as const
                ).map(([key, label, placeholder]) => (
                  <label key={key} className="block text-[12px] text-[color:var(--app-muted)]">
                    {label}
                    <input
                      required={key !== "phone"}
                      value={form[key]}
                      onChange={(e) => setForm((c) => ({ ...c, [key]: e.target.value }))}
                      placeholder={placeholder}
                      className={fieldClass}
                    />
                  </label>
                ))}
                <label className="block text-[12px] text-[color:var(--app-muted)]">
                  Sequence
                  <select
                    value={form.sequenceId}
                    onChange={(e) => setForm((c) => ({ ...c, sequenceId: e.target.value }))}
                    className={fieldClass}
                  >
                    {(overview?.sequences || []).map((seq) => (
                      <option key={seq.id} value={seq.id}>
                        {seq.name}
                        {seq.is_default ? " (default)" : ""}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="grid gap-2 sm:grid-cols-2">
                  <label className="block text-[12px] text-[color:var(--app-muted)]">
                    Lead from
                    <select
                      value={form.sourceChannel}
                      onChange={(e) =>
                        setForm((c) => ({ ...c, sourceChannel: e.target.value, source: e.target.value }))
                      }
                      className={fieldClass}
                    >
                      {LEAD_SOURCES.map((s) => (
                        <option key={s.value} value={s.value}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-[12px] text-[color:var(--app-muted)]">
                    Who is in charge
                    <select
                      value={form.assignedUserId}
                      onChange={(e) => setForm((c) => ({ ...c, assignedUserId: e.target.value }))}
                      className={fieldClass}
                    >
                      <option value="">Unassigned</option>
                      {members.map((member) => (
                        <option key={member.id} value={member.id}>
                          {member.name || member.email}
                          {member.role ? ` (${member.role})` : ""}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <label className="block text-[12px] text-[color:var(--app-muted)]">
                  Source detail
                  <input
                    value={form.sourceDetail}
                    onChange={(e) => setForm((c) => ({ ...c, sourceDetail: e.target.value }))}
                    placeholder="e.g. Referred by Priya / Instagram DM / stall at Expo"
                    className={fieldClass}
                  />
                </label>
                <label className="block text-[12px] text-[color:var(--app-muted)]">
                  Notes
                  <textarea
                    value={form.notes}
                    onChange={(e) => setForm((c) => ({ ...c, notes: e.target.value }))}
                    placeholder="Context for the next follow-up — budget, timing, what they asked…"
                    rows={4}
                    className={cn(fieldClass, "min-h-[6.5rem] resize-y")}
                  />
                </label>
                <div className="grid gap-2 sm:grid-cols-2">
                  <label className="block text-[12px] text-[color:var(--app-muted)]">
                    UTM campaign
                    <input
                      value={form.utmCampaign}
                      onChange={(e) => setForm((c) => ({ ...c, utmCampaign: e.target.value }))}
                      placeholder="spring_ngo"
                      className={fieldClass}
                    />
                  </label>
                  <label className="flex items-end gap-2 pb-2 text-[12px] text-[color:var(--app-muted)]">
                    <input
                      type="checkbox"
                      checked={form.optedInWhatsapp}
                      onChange={(e) => setForm((c) => ({ ...c, optedInWhatsapp: e.target.checked }))}
                    />
                    WhatsApp opt-in
                  </label>
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#f04420] text-sm font-medium text-white disabled:opacity-60"
                >
                  {saving ? <LoaderCircle className="size-4 animate-spin" /> : <Plus className="size-4" />}
                  {saving ? "Saving…" : "Save lead"}
                </button>
              </form>
            </CrmPanel>
            <CrmPanel tint="dark" className="p-4" delay={0.08}>
              <h2 className="text-base font-semibold">Leads ({leads.length})</h2>
              <ul className="mt-3 space-y-2">
                {leads.map((lead) => {
                  const sourceLabel =
                    LEAD_SOURCES.find((s) => s.value === (lead.source_channel || lead.source))?.label ||
                    lead.source_channel ||
                    lead.source ||
                    "—"
                  return (
                  <li key={lead.id} className="crm-chip-3d rounded-2xl border border-[color:var(--app-border)] bg-[var(--app-soft)] px-3 py-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold">{lead.organisation_name}</p>
                        <p className="text-[12px] text-[color:var(--app-muted)]">
                          {lead.contact_name} · {lead.contact_email}
                        </p>
                      </div>
                      <span className="rounded-full bg-[var(--app-chip)] px-2 py-0.5 text-[10px] font-semibold uppercase text-[var(--app-chip-ink)]">
                        {lead.stage}
                      </span>
                    </div>
                    <div className="mt-2 space-y-0.5 text-[11px] text-[color:var(--app-muted)]">
                      <p>
                        From: {sourceLabel}
                        {lead.source_detail ? ` · ${lead.source_detail}` : ""}
                      </p>
                      <p>
                        In charge:{" "}
                        {lead.assigned_name || lead.assigned_email || "Unassigned"}
                      </p>
                      {lead.notes ? (
                        <p className="line-clamp-2 text-[var(--app-ink)]/75">Notes: {lead.notes}</p>
                      ) : null}
                    </div>
                    <p className="mt-2 text-[12px] text-[color:var(--app-muted)]">
                      {lead.next_job
                        ? `Next: ${lead.next_job.prompt_key} · ${fmtWhen(lead.next_job.scheduled_at)}`
                        : "No pending follow-up"}
                    </p>
                    {lead.next_job ? (
                      <button
                        type="button"
                        disabled={Boolean(sendingId)}
                        onClick={() => void onApproveSend(lead.id)}
                        className="mt-2 inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#f04420] px-3 text-[12px] font-medium text-white "
                      >
                        <Mail className="size-3.5" /> Approve & send next
                      </button>
                    ) : null}
                  </li>
                  )
                })}
              </ul>
            </CrmPanel>
          </div>
          </div>
        ) : null}

        {nav === "sequences" ? (
          <div className="space-y-3">
            {loading && !(overview?.sequences || []).length ? (
              <CrmPanel tint="glass" className="min-h-[14rem]">
                <AppLoader label="Loading sequences…" />
              </CrmPanel>
            ) : (
              <>
                <div>
                  <h1 className="text-xl font-semibold tracking-tight">Sequences</h1>
                  <p className="mb-3 text-[12px] text-[color:var(--app-muted)]">
                    What the agent does — the workflow that runs on each lead.
                  </p>
                </div>
                <div className="min-w-0 space-y-3">
                  {sequenceLoading || !selectedSequenceId ? (
                    <CrmPanel tint="dark" className="min-h-[22rem] p-0">
                      <AppLoader label="Loading sequence builder…" />
                    </CrmPanel>
                  ) : (
                    <SequenceBuilder
                      key={selectedSequenceId}
                      graph={sequenceGraph}
                      onChange={setSequenceGraph}
                      onSave={() => void onSaveSequenceGraph()}
                      onTestRun={() => void onTestSequenceRun()}
                      saving={sequenceSaving}
                      testing={sequenceTesting}
                      playbooks={overview?.sequences || []}
                      selectedPlaybookId={selectedSequenceId}
                      onSelectPlaybook={setSelectedSequenceId}
                      onNewPlaybook={() => setNewSequenceOpen(true)}
                      draftName={draftName}
                      onDraftNameChange={setDraftName}
                      onDuplicatePlaybook={() => void onDuplicateSequence()}
                      onDeletePlaybook={() => void onDeleteSequence()}
                      onSetDefaultPlaybook={() => void onSetDefault(selectedSequenceId)}
                    />
                  )}

                  {sequenceTestLog.length ? (
                    <CrmPanel tint="glass" className="p-3.5">
                      <h3 className="text-sm font-semibold">Test run log</h3>
                      <p className="mt-0.5 text-[11px] text-[color:var(--app-muted)]">
                        Dummy lead walkthrough — nothing was sent.
                      </p>
                      <ol className="mt-3 space-y-2">
                        {sequenceTestLog.map((row, index) => (
                          <li
                            key={`${row.nodeId}-${index}`}
                            className="rounded-xl border border-[color:var(--app-border)] bg-[var(--app-soft)] px-3 py-2"
                          >
                            <div className="flex flex-wrap items-center gap-2 text-[11px]">
                              <span className="rounded-full bg-[var(--app-soft-2)] px-1.5 py-0.5 font-semibold uppercase tracking-[0.08em]">
                                {row.type}
                              </span>
                              <span className="text-[#f04420]">{row.status}</span>
                              <span className="text-[color:var(--app-muted)]">{row.detail}</span>
                            </div>
                            {row.subject ? (
                              <p className="mt-1 text-[12px] font-medium">{row.subject}</p>
                            ) : null}
                            {row.body ? (
                              <pre className="mt-1 whitespace-pre-wrap font-sans text-[11px] text-[color:var(--app-faint)]">
                                {row.body}
                              </pre>
                            ) : null}
                          </li>
                        ))}
                      </ol>
                    </CrmPanel>
                  ) : null}
                </div>

                <NewSequenceModal
                  open={newSequenceOpen}
                  templates={sequenceTemplates}
                  onClose={() => setNewSequenceOpen(false)}
                  onCreate={(payload) => void onCreateSequence(payload)}
                />
              </>
            )}
          </div>
        ) : null}

        {nav === "calendar" ? (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-[color:var(--app-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-[#f0a04b]" /> Festival / holiday
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-[#3ecf8e]" /> Occasion
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-[#f04420]" /> Follow-up
              </span>
              <span className="ml-auto inline-flex items-center gap-2 text-[10px]">
                {occasionsLoading ? (
                  <>
                    <span className="app-loader app-loader--sm" aria-hidden="true">
                      <span className="app-loader__ring" />
                      <span className="app-loader__core" />
                      <span className="app-loader__spark" />
                    </span>
                    <span>Loading festivals…</span>
                  </>
                ) : (
                  `${monthOccasions.length} festivals/occasions this month`
                )}
              </span>
            </div>
            {occasionsWarning ? (
              <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
                Holiday feed warning: {occasionsWarning}. Showing built-in occasions.
              </p>
            ) : null}

            <div className="grid gap-2.5 xl:grid-cols-[1.35fr_0.65fr]">
              <CrmPanel tint="dark" className="p-3">
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-[13px] font-semibold">Calendar</h2>
                    <p className="text-[11px] text-[color:var(--app-muted)]">
                      Auto-filled India festivals + outreach occasions · {monthLabel(calCursor.year, calCursor.month)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const now = new Date()
                        setCalCursor({ year: now.getFullYear(), month: now.getMonth() })
                        setSelectedDay(dayKey(now))
                      }}
                      className="h-7 rounded-md border border-[color:var(--app-border)] px-2.5 text-[11px] font-medium"
                    >
                      Today
                    </button>
                    <button
                      type="button"
                      aria-label="Previous month"
                      onClick={() =>
                        setCalCursor((c) => {
                          const d = new Date(c.year, c.month - 1, 1)
                          return { year: d.getFullYear(), month: d.getMonth() }
                        })
                      }
                      className="grid size-7 place-items-center rounded-md border border-[color:var(--app-border)]"
                    >
                      <ChevronLeft className="size-3.5" />
                    </button>
                    <p className="min-w-[8.5rem] text-center text-[12px] font-semibold">
                      {monthLabel(calCursor.year, calCursor.month)}
                    </p>
                    <button
                      type="button"
                      aria-label="Next month"
                      onClick={() =>
                        setCalCursor((c) => {
                          const d = new Date(c.year, c.month + 1, 1)
                          return { year: d.getFullYear(), month: d.getMonth() }
                        })
                      }
                      className="grid size-7 place-items-center rounded-md border border-[color:var(--app-border)]"
                    >
                      <ChevronRight className="size-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold uppercase tracking-[0.08em] text-[color:var(--app-faint)]">
                  {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                    <div key={d} className="py-1">
                      {d}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {calendarCells.map((cell) => {
                    if (!cell.date) return <div key={cell.key} className="min-h-[4.5rem] rounded-lg bg-transparent" />
                    const key = cell.key
                    const dayJobs = jobsByDay.get(key) || []
                    const dayOccasions = occasionsByDay.get(key) || []
                    const isSelected = key === selectedDay
                    const isToday = key === todayKey
                    const chips = [
                      ...dayOccasions.slice(0, 1).map((item) => ({
                        id: `o-${item.date}-${item.name}`,
                        label: item.name,
                        tone: item.kind === "festival" ? "festival" : "occasion",
                      })),
                      ...dayJobs.slice(0, dayOccasions.length ? 1 : 2).map((job) => ({
                        id: job.id,
                        label: job.organisation_name,
                        tone: "job",
                      })),
                    ]
                    const extra = dayOccasions.length + dayJobs.length - chips.length
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setSelectedDay(key)}
                        className={cn(
                          "min-h-[4.5rem] rounded-lg border p-1.5 text-left transition-colors",
                          isSelected
                            ? "border-[#f04420]/40 bg-[#f04420]/10"
                            : dayOccasions.length
                              ? "border-[#f0a04b]/40 bg-[#f0a04b]/15 hover:border-[#f0a04b]/60"
                              : "border-[color:var(--app-border)] bg-[var(--app-soft)] hover:border-[color:var(--app-border)]",
                        )}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span
                            className={cn(
                              "inline-flex size-5 items-center justify-center rounded-full text-[11px] font-semibold",
                              isToday ? "bg-[#f04420] text-white" : "text-[var(--app-ink)]",
                            )}
                          >
                            {cell.date.getDate()}
                          </span>
                          {dayOccasions.length ? (
                            <span
                              className={cn(
                                "size-1.5 rounded-full",
                                dayOccasions.some((o) => o.kind === "festival") ? "bg-[#f0a04b]" : "bg-[#3ecf8e]",
                              )}
                            />
                          ) : null}
                        </div>
                        <div className="mt-1 space-y-0.5">
                          {chips.map((chip) => (
                            <p
                              key={chip.id}
                              className={cn(
                                "truncate rounded px-1 py-0.5 text-[9px] font-medium",
                                chip.tone === "festival"
                                  ? "bg-[#f0a04b]/20 text-[#f0d7b0]"
                                  : chip.tone === "occasion"
                                    ? "bg-emerald-400/15 text-emerald-200"
                                    : "bg-[var(--app-soft)] text-[color:var(--app-muted)]",
                              )}
                            >
                              {chip.label}
                            </p>
                          ))}
                          {extra > 0 ? <p className="px-1 text-[9px] text-[#f04420]">+{extra} more</p> : null}
                        </div>
                      </button>
                    )
                  })}
                </div>
              </CrmPanel>

              <CrmPanel tint="dark" className="p-3" delay={0.08}>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-[13px] font-semibold">
                      {new Date(`${selectedDay}T12:00:00`).toLocaleDateString("en-IN", {
                        weekday: "short",
                        day: "numeric",
                        month: "short",
                      })}
                    </h2>
                    <p className="text-[11px] text-[color:var(--app-muted)]">
                      {selectedOccasions.length} occasion{selectedOccasions.length === 1 ? "" : "s"} ·{" "}
                      {selectedJobs.length} follow-up{selectedJobs.length === 1 ? "" : "s"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setNav("leads")}
                    className="rounded-md bg-[#f04420] px-2.5 py-1 text-[11px] font-medium text-white"
                  >
                    Add lead
                  </button>
                </div>

                {selectedOccasions.length ? (
                  <ul className="mb-2 space-y-2">
                    {selectedOccasions.map((item) => (
                      <li
                        key={`${item.date}-${item.name}`}
                        className={cn(
                          "rounded-xl border p-2.5",
                          item.kind === "festival"
                            ? "border-[#f0a04b]/40 bg-[#f0a04b]/15"
                            : "border-emerald-400/30 bg-emerald-400/10",
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[12px] font-semibold">{item.name}</p>
                          <span className="rounded-full bg-[var(--app-soft)] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.08em] text-[color:var(--app-muted)]">
                            {item.kind}
                          </span>
                        </div>
                        {item.tip ? <p className="mt-1 text-[11px] text-[color:var(--app-muted)]">{item.tip}</p> : null}
                      </li>
                    ))}
                  </ul>
                ) : null}

                {selectedJobs.length === 0 && selectedOccasions.length === 0 ? (
                  <p className="py-6 text-[12px] text-[color:var(--app-muted)]">No festivals or follow-ups this day.</p>
                ) : null}

                {selectedJobs.length ? (
                  <ul className="space-y-2">
                    {selectedJobs.map((job) => {
                      const lead = leads.find((l) => l.contact_email === job.contact_email)
                      return (
                        <li key={job.id} className="rounded-xl border border-[color:var(--app-border)] p-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-[12px] font-semibold">{job.organisation_name}</p>
                              <p className="text-[11px] text-[color:var(--app-muted)]">
                                {job.contact_name || "Contact"} · {job.prompt_key || "follow-up"}
                              </p>
                            </div>
                            <span className="rounded-full bg-[var(--app-chip)] px-1.5 py-0.5 text-[9px] font-semibold text-[var(--app-chip-ink)]">
                              Day {job.delay_days ?? "—"}
                            </span>
                          </div>
                          <p className="mt-1 text-[10px] text-[color:var(--app-faint)]">{fmtWhen(job.scheduled_at)}</p>
                          <button
                            type="button"
                            disabled={Boolean(sendingId)}
                            onClick={() => void onApproveSend(lead?.id || null, job.id)}
                            className="mt-2 inline-flex h-7 items-center gap-1 rounded-md bg-[#f04420] px-2.5 text-[11px] font-medium text-white disabled:opacity-50"
                          >
                            {sendingId === (job.id || lead?.id) ? (
                              <LoaderCircle className="size-3 animate-spin" />
                            ) : (
                              <Mail className="size-3" />
                            )}
                            Approve & send
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                ) : null}

                <div className="mt-3 rounded-lg bg-[#f6f4f0] px-2.5 py-2 text-[11px] text-[color:var(--app-muted)]">
                  {monthOccasions.length} festivals/occasions this month · {jobs.length} pending follow-ups
                </div>
              </CrmPanel>
            </div>
          </div>
        ) : null}

        {nav === "approvals" ? (
          <CrmPanel tint="dark" className="p-4">
            <h2 className="text-base font-semibold">Approvals</h2>
            <p className="mt-1 text-sm text-[color:var(--app-muted)]">Same drafts as Today — approve to send the next due email.</p>
            <div className="mt-4">
              <button type="button" onClick={() => setNav("today")} className="text-sm font-medium text-[#f04420]">
                Open Today drafts →
              </button>
            </div>
          </CrmPanel>
        ) : null}

        {nav === "users" ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h1 className="text-xl font-semibold tracking-tight">Users</h1>
                <p className="text-[12px] text-[color:var(--app-muted)]">
                  People with access to {getActiveWorkspace().name}.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void refreshMembers()}
                className="h-8 rounded-lg border border-[color:var(--app-border)] bg-[var(--app-soft)] px-3 text-[12px] font-medium"
              >
                Refresh
              </button>
            </div>

            {authUser?.isAdmin ? (
              <CrmPanel tint="dark" className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold">Invite teammate</h2>
                  <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#f04420]">
                    Admin
                  </span>
                </div>
                <p className="mt-1 text-[12px] text-[color:var(--app-muted)]">
                  Create a login for this workspace. We email the password when mail is configured.
                </p>
                <form
                  onSubmit={onInviteMember}
                  className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_auto]"
                >
                  <input
                    required
                    type="email"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="teammate@company.com"
                    className="rounded-xl border border-[color:var(--app-border)] bg-[var(--app-input)] px-3 py-2 text-[12px] outline-none"
                  />
                  <input
                    value={inviteName}
                    onChange={(e) => setInviteName(e.target.value)}
                    placeholder="Name (optional)"
                    className="rounded-xl border border-[color:var(--app-border)] bg-[var(--app-input)] px-3 py-2 text-[12px] outline-none"
                  />
                  <button
                    type="submit"
                    disabled={inviteBusy}
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#f04420] px-4 text-[12px] font-semibold text-white disabled:opacity-60"
                  >
                    {inviteBusy ? <LoaderCircle className="size-3.5 animate-spin" /> : <Plus className="size-3.5" />}
                    Invite
                  </button>
                </form>
                {inviteResult ? (
                  <div className="mt-3 rounded-xl border border-[color:var(--app-border)] bg-[var(--app-soft)] px-3 py-2 text-[12px]">
                    <p>
                      {inviteResult.mailed
                        ? "Use this password now — SES accepted the send, but inbox delivery often fails (spam / Mail Manager rules). A copy also went to the admin inbox."
                        : "Mail did not send — share this password securely."}
                    </p>
                    <p className="mt-1 font-mono text-[11px]">Password: {inviteResult.password}</p>
                    <p className="mt-0.5 font-mono text-[11px] text-[color:var(--app-muted)]">
                      Login: {inviteResult.loginUrl}
                    </p>
                  </div>
                ) : null}
              </CrmPanel>
            ) : null}

            <CrmPanel tint="glass" className="overflow-hidden p-0">
              {membersLoading ? (
                <div className="min-h-[10rem]">
                  <AppLoader label="Loading users…" />
                </div>
              ) : members.length === 0 ? (
                <div className="px-4 py-8 text-center text-[13px] text-[color:var(--app-muted)]">
                  No members yet for this workspace.
                </div>
              ) : (
                <ul className="divide-y divide-[color:var(--app-border)]">
                  {members.map((member) => {
                    const busy = memberBusyId === member.id
                    const editing = editingMemberId === member.id
                    return (
                      <li key={member.id} className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="grid size-9 shrink-0 place-items-center rounded-2xl bg-[var(--app-soft)] text-[11px] font-semibold">
                            {initials(member.name || member.email)}
                          </span>
                          <div className="min-w-0 flex-1">
                            {editing ? (
                              <div className="grid gap-2 sm:grid-cols-[1fr_8rem]">
                                <input
                                  value={editName}
                                  onChange={(e) => setEditName(e.target.value)}
                                  placeholder="Name"
                                  className="rounded-xl border border-[color:var(--app-border)] bg-[var(--app-input)] px-3 py-1.5 text-[12px] outline-none"
                                />
                                <select
                                  value={editRole}
                                  onChange={(e) => setEditRole(e.target.value)}
                                  className="rounded-xl border border-[color:var(--app-border)] bg-[var(--app-input)] px-3 py-1.5 text-[12px] outline-none"
                                >
                                  <option value="member">Member</option>
                                  <option value="owner">Owner</option>
                                  <option value="admin">Admin</option>
                                </select>
                              </div>
                            ) : (
                              <>
                                <p className="truncate text-[13px] font-medium">
                                  {member.name || member.email}
                                </p>
                                <p className="truncate text-[11px] text-[color:var(--app-muted)]">
                                  {member.email}
                                </p>
                              </>
                            )}
                          </div>
                          {!editing ? (
                            <div className="flex flex-col items-end gap-0.5">
                              <span className="rounded-full bg-[var(--app-soft)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em]">
                                {member.role || "member"}
                              </span>
                              {member.isAdmin ? (
                                <span className="text-[10px] font-medium text-[#f04420]">Platform admin</span>
                              ) : null}
                            </div>
                          ) : null}
                          {authUser?.isAdmin ? (
                            <div className="flex flex-wrap items-center gap-1">
                              {editing ? (
                                <>
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => void onSaveMember(member.id)}
                                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#f04420] px-2.5 text-[11px] font-semibold text-white disabled:opacity-60"
                                  >
                                    {busy ? <LoaderCircle className="size-3 animate-spin" /> : <Check className="size-3" />}
                                    Save
                                  </button>
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => setEditingMemberId(null)}
                                    className="h-8 rounded-lg border border-[color:var(--app-border)] bg-[var(--app-soft)] px-2.5 text-[11px] font-medium"
                                  >
                                    Cancel
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => void onResendMember(member)}
                                    title="Resend invite"
                                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[color:var(--app-border)] bg-[var(--app-soft)] px-2.5 text-[11px] font-medium disabled:opacity-60"
                                  >
                                    {busy ? <LoaderCircle className="size-3 animate-spin" /> : <Mail className="size-3" />}
                                    Resend
                                  </button>
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => startEditMember(member)}
                                    title="Edit"
                                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[color:var(--app-border)] bg-[var(--app-soft)] px-2.5 text-[11px] font-medium disabled:opacity-60"
                                  >
                                    <Pencil className="size-3" />
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    disabled={busy || member.id === authUser.id}
                                    onClick={() => void onDeleteMember(member)}
                                    title="Delete"
                                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[color:var(--app-border)] bg-[var(--app-soft)] px-2.5 text-[11px] font-medium text-[#b42318] disabled:opacity-60"
                                  >
                                    <Trash2 className="size-3" />
                                    Delete
                                  </button>
                                </>
                              )}
                            </div>
                          ) : null}
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </CrmPanel>
          </div>
        ) : null}

        {nav === "settings" ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h1 className="text-xl font-semibold tracking-tight">Settings</h1>
                <p className="text-[12px] text-[color:var(--app-muted)]">
                  Shared integrations foundation — connect once, used by WhatsApp, Meta, Google and capture.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ["integrations", "Integrations"],
                    ["whatsapp", "WhatsApp"],
                    ["forms", "Forms"],
                    ["social", "Social"],
                    ["google", "Google"],
                    ["audit", "Audit log"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSettingsTab(id)}
                    className={cn(
                      "h-8 rounded-lg px-3 text-[12px] font-medium",
                      settingsTab === id
                        ? "bg-[#f04420] text-white "
                        : "crm-chip-3d border border-[color:var(--app-border)] bg-[var(--app-soft)]",
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {settingsTab === "integrations" ? (
              <div className="space-y-3">
                <CrmPanel tint="dark" className="px-3.5 py-2.5">
                  <p className="text-[12px] text-[var(--app-ink)]/75">
                    Connect asks for the same credentials developers use (App ID/secret, tokens, account IDs),
                    then verifies against Meta/Google APIs before saving. Secrets encrypt at rest (AES-GCM;
                    Azure Key Vault when configured). Webhooks:{" "}
                    <code className="text-[var(--app-ink)]/90">POST /api/crm/webhooks/&#123;platform&#125;</code>
                  </p>
                </CrmPanel>
                {integrationsLoading ? (
                  <CrmPanel tint="glass" className="min-h-[12rem]">
                    <AppLoader label="Loading integrations…" />
                  </CrmPanel>
                ) : (
                  <div className="grid gap-2.5 md:grid-cols-2 xl:grid-cols-3">
                    {integrations.map((item, index) => {
                      const statusLabel =
                        item.connected && item.isStub
                          ? "Demo connected"
                          : item.status === "connected"
                            ? "Connected"
                            : item.status === "reconnect_required"
                              ? "Reconnect required"
                              : "Not connected"
                      return (
                        <CrmPanel key={item.provider} tint="dark" className="p-3" delay={0.03 * index}>
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-[13px] font-semibold">{item.name}</p>
                              <p className="mt-0.5 text-[11px] capitalize text-[color:var(--app-faint)]">
                                {item.group} · phase {item.phase}
                              </p>
                            </div>
                            <span
                              className={cn(
                                "rounded-full px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.06em]",
                                item.connected && item.isStub
                                  ? "bg-[#fff1d6] text-[#8a5a12]"
                                  : item.connected
                                    ? "bg-emerald-400/15 text-emerald-200"
                                    : item.status === "reconnect_required"
                                      ? "bg-[#fff1d6] text-[#8a5a12]"
                                      : "bg-[#f1efea] text-[color:var(--app-muted)]",
                              )}
                            >
                              {statusLabel}
                            </span>
                          </div>
                          <p className="mt-2 text-[11px] leading-snug text-[color:var(--app-muted)]">{item.description}</p>
                          <div className="mt-2 space-y-0.5 text-[11px] text-[color:var(--app-muted)]">
                            <p>
                              Account:{" "}
                              <span className="font-medium text-[var(--app-ink)]">{item.accountName || "—"}</span>
                            </p>
                            <p>
                              Last sync:{" "}
                              <span className="font-medium text-[var(--app-ink)]">
                                {item.lastSyncAt ? fmtWhen(item.lastSyncAt) : "Never"}
                              </span>
                            </p>
                          </div>
                          {item.reconnectMessage ? (
                            <p className="mt-2 rounded-lg bg-[#fff1d6] px-2 py-1.5 text-[11px] text-[#8a5a12]">
                              {item.reconnectMessage}
                            </p>
                          ) : null}
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              disabled={integrationBusy === item.provider}
                              onClick={() => void openConnectModal(item.provider)}
                              className="inline-flex h-7 items-center rounded-md bg-[#f04420] px-2.5 text-[11px] font-medium text-white disabled:opacity-50"
                            >
                              {integrationBusy === item.provider
                                ? "…"
                                : item.connected
                                  ? "Update credentials"
                                  : "Connect"}
                            </button>
                            {item.connected ? (
                              <button
                                type="button"
                                disabled={integrationBusy === item.provider}
                                onClick={() => void onDisconnectIntegration(item.provider, item.name)}
                                className="inline-flex h-7 items-center rounded-md border border-[color:var(--app-border)] px-2.5 text-[11px] disabled:opacity-50"
                              >
                                Disconnect
                              </button>
                            ) : null}
                          </div>
                        </CrmPanel>
                      )
                    })}
                  </div>
                )}

                {connectOpen && connectSchema ? (
                  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm">
                    <form
                      onSubmit={submitConnectForm}
                      className="max-h-[90svh] w-full max-w-lg overflow-auto rounded-[1.25rem] border border-[color:var(--app-border)] bg-[var(--app-card)] p-4 text-[var(--app-ink)] shadow-2xl"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="text-base font-semibold">Connect {connectSchema.name}</h3>
                            <p className="mt-1 text-[12px] text-[color:var(--app-muted)]">{connectSchema.docs}</p>
                          </div>
                          <button
                            type="button"
                            className="text-[12px] text-[color:var(--app-muted)]"
                            onClick={() => {
                              setConnectOpen(false)
                              setConnectSchema(null)
                            }}
                          >
                            Close
                          </button>
                        </div>
                        <div className="mt-3 space-y-2.5">
                          {connectSchema.fields.map((field) => (
                            <label key={field.key} className="block text-[12px] text-[color:var(--app-muted)]">
                              {field.label}
                              {field.required ? " *" : ""}
                              {field.type === "select" ? (
                                <select
                                  value={connectValues[field.key] || ""}
                                  onChange={(e) =>
                                    setConnectValues((c) => ({ ...c, [field.key]: e.target.value }))
                                  }
                                  className={fieldClass}
                                >
                                  {(field.options || []).map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                      {opt.label}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <input
                                  type={field.type}
                                  required={field.required}
                                  value={connectValues[field.key] || ""}
                                  placeholder={field.placeholder}
                                  onChange={(e) =>
                                    setConnectValues((c) => ({ ...c, [field.key]: e.target.value }))
                                  }
                                  className={fieldClass}
                                  autoComplete="off"
                                />
                              )}
                            </label>
                          ))}
                        </div>
                        {connectError ? (
                          <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-700">
                            {connectError}
                          </p>
                        ) : null}
                        <div className="mt-4 flex justify-end gap-2">
                          <button
                            type="button"
                            className="h-9 rounded-lg border border-[color:var(--app-border)] px-3 text-[12px]"
                            onClick={() => {
                              setConnectOpen(false)
                              setConnectSchema(null)
                            }}
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            disabled={Boolean(integrationBusy)}
                            className="inline-flex h-9 items-center rounded-lg bg-[#f04420] px-3 text-[12px] font-medium text-white disabled:opacity-50"
                          >
                            {integrationBusy === connectSchema.provider ? (
                              <LoaderCircle className="mr-1.5 size-3.5 animate-spin" />
                            ) : null}
                            Verify & connect
                          </button>
                        </div>
                      </div>
                    </form>
                  </div>
                ) : null}
              </div>
            ) : null}

            {settingsTab === "whatsapp" ? (
              <div className="grid gap-2.5 xl:grid-cols-[1fr_1fr]">
                <CrmPanel tint="dark" className="p-3">
                  <h2 className="text-[13px] font-semibold">Template manager</h2>
                  <p className="mt-1 text-[11px] text-[color:var(--app-muted)]">
                    First outbound must be Meta-approved. Free-text only inside the 24h window after the lead
                    messages you. STOP / START handled on inbound.
                  </p>
                  <div className="mt-3 space-y-2">
                    <input
                      value={waDraft.name}
                      onChange={(e) => setWaDraft((c) => ({ ...c, name: e.target.value }))}
                      placeholder="template_name"
                      className={fieldClass}
                    />
                    <select
                      value={waDraft.category}
                      onChange={(e) => setWaDraft((c) => ({ ...c, category: e.target.value }))}
                      className={fieldClass}
                    >
                      {["MARKETING", "UTILITY", "AUTHENTICATION"].map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <textarea
                      value={waDraft.bodyText}
                      onChange={(e) => setWaDraft((c) => ({ ...c, bodyText: e.target.value }))}
                      rows={3}
                      placeholder="Hello {{1}}, …"
                      className={fieldClass}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        void api(orgPath("/api/crm/whatsapp"), {
                          method: "POST",
                          body: JSON.stringify(waDraft),
                        })
                          .then(() => {
                            setNotice("Template saved")
                            setWaDraft({ name: "", bodyText: "", category: "MARKETING" })
                            return refreshChannels()
                          })
                          .catch((err) => setError(err instanceof Error ? err.message : "Save failed"))
                      }}
                      className="inline-flex h-8 items-center rounded-lg bg-[#f04420] px-3 text-[12px] font-medium text-white"
                    >
                      Save template
                    </button>
                  </div>
                </CrmPanel>
                <CrmPanel tint="dark" className="p-3" delay={0.06}>
                  <h2 className="text-[13px] font-semibold">Approval status</h2>
                  <ul className="mt-3 space-y-2">
                    {waTemplates.map((t) => (
                      <li key={t.id} className="crm-chip-3d rounded-xl border border-[color:var(--app-border)] bg-[var(--app-soft)] px-3 py-2">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[12px] font-semibold">{t.name}</p>
                          <span
                            className={cn(
                              "rounded-full px-1.5 py-0.5 text-[9px] font-semibold uppercase",
                              t.meta_status === "approved"
                                ? "bg-emerald-400/15 text-emerald-200"
                                : t.meta_status === "pending"
                                  ? "bg-[#fff1d6] text-[#8a5a12]"
                                  : "bg-[#f1efea] text-[color:var(--app-muted)]",
                            )}
                          >
                            {t.meta_status}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-[color:var(--app-muted)]">{t.body_text}</p>
                        <p className="mt-1 text-[10px] text-[color:var(--app-faint)]">
                          {t.category} · {t.language}
                        </p>
                      </li>
                    ))}
                  </ul>
                </CrmPanel>
              </div>
            ) : null}

            {settingsTab === "forms" ? (
              <div className="space-y-2.5">
                <CrmPanel tint="dark" className="px-3.5 py-2.5">
                  <p className="text-[12px] text-[var(--app-ink)]/75">
                    Public submit:{" "}
                    <code className="text-[var(--app-ink)]/90">POST /api/crm/forms?action=submit&amp;key=YOUR_KEY</code> · Meta
                    Lead Ads:{" "}
                    <code className="text-[var(--app-ink)]/90">POST /api/crm/webhooks/meta_ads?org=YOUR_ORG&amp;dev=1</code>
                  </p>
                </CrmPanel>
                <div className="grid gap-2.5 md:grid-cols-2">
                  {formEndpoints.map((form) => (
                    <CrmPanel key={form.id} tint="dark" className="p-3">
                      <p className="text-[13px] font-semibold">{form.name}</p>
                      <p className="mt-1 text-[11px] text-[color:var(--app-muted)]">Source: {form.default_source}</p>
                      <p className="mt-2 break-all rounded-lg bg-[#f6f4f0] px-2 py-1.5 font-mono text-[11px]">
                        {form.public_key}
                      </p>
                      <button
                        type="button"
                        className="mt-2 text-[11px] font-medium text-[#f04420]"
                        onClick={() => {
                          void navigator.clipboard.writeText(form.public_key)
                          setNotice("Form key copied")
                        }}
                      >
                        Copy key
                      </button>
                    </CrmPanel>
                  ))}
                </div>
              </div>
            ) : null}

            {settingsTab === "social" ? (
              <div className="grid gap-2.5 xl:grid-cols-[0.9fr_1.1fr]">
                <CrmPanel tint="dark" className="p-3">
                  <h2 className="text-[13px] font-semibold">Draft post</h2>
                  <p className="mt-1 text-[11px] text-[color:var(--app-muted)]">Approve-before-post is on by default.</p>
                  <textarea
                    value={socialCaption}
                    onChange={(e) => setSocialCaption(e.target.value)}
                    rows={4}
                    placeholder="AI-ready caption for Instagram / Facebook…"
                    className={cn(fieldClass, "mt-3")}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      void api(orgPath("/api/crm/social"), {
                        method: "POST",
                        body: JSON.stringify({ provider: "instagram", caption: socialCaption, postType: "post" }),
                      })
                        .then(() => {
                          setSocialCaption("")
                          setNotice("Post queued for approval")
                          return refreshChannels()
                        })
                        .catch((err) => setError(err instanceof Error ? err.message : "Draft failed"))
                    }}
                    className="mt-2 inline-flex h-8 items-center rounded-lg bg-[#f04420] px-3 text-[12px] font-medium text-white"
                  >
                    Queue for approval
                  </button>
                </CrmPanel>
                <CrmPanel tint="dark" className="p-3" delay={0.06}>
                  <h2 className="text-[13px] font-semibold">Approval queue</h2>
                  <ul className="mt-3 space-y-2">
                    {socialPosts.length === 0 ? (
                      <p className="py-4 text-[12px] text-[color:var(--app-muted)]">No drafts yet.</p>
                    ) : (
                      socialPosts.map((post) => (
                        <li key={post.id} className="crm-chip-3d rounded-xl border border-[color:var(--app-border)] bg-[var(--app-soft)] px-3 py-2">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-[12px] font-semibold capitalize">
                              {post.provider} · {post.post_type}
                            </p>
                            <span className="rounded-full bg-[var(--app-chip)] px-1.5 py-0.5 text-[9px] font-semibold text-[var(--app-chip-ink)]">
                              {post.status}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-[color:var(--app-muted)]">{post.caption}</p>
                          {post.status === "pending_approval" ? (
                            <div className="mt-2 flex gap-1.5">
                              <button
                                type="button"
                                className="h-7 rounded-md bg-[#f04420] px-2.5 text-[11px] text-white"
                                onClick={() => {
                                  void api(orgPath(`/api/crm/social?id=${post.id}&action=approve`), {
                                    method: "POST",
                                    body: "{}",
                                  }).then(() => refreshChannels())
                                }}
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                className="h-7 rounded-md border border-[color:var(--app-border)] px-2.5 text-[11px]"
                                onClick={() => {
                                  void api(orgPath(`/api/crm/social?id=${post.id}&action=publish`), {
                                    method: "POST",
                                    body: "{}",
                                  }).then(() => {
                                    setNotice("Published (simulated until Meta OAuth)")
                                    return refreshChannels()
                                  })
                                }}
                              >
                                Publish
                              </button>
                              <button
                                type="button"
                                className="h-7 rounded-md border border-[color:var(--app-border)] px-2.5 text-[11px]"
                                onClick={() => {
                                  void api(orgPath(`/api/crm/social?id=${post.id}&action=reject`), {
                                    method: "POST",
                                    body: JSON.stringify({ reason: "Needs edit" }),
                                  }).then(() => refreshChannels())
                                }}
                              >
                                Reject
                              </button>
                            </div>
                          ) : null}
                        </li>
                      ))
                    )}
                  </ul>
                </CrmPanel>
              </div>
            ) : null}

            {settingsTab === "google" ? (
              <div className="space-y-2.5">
                <CrmPanel tint="dark" className="p-3">
                  <h2 className="text-[13px] font-semibold">SEO & Analytics</h2>
                  <p className="mt-1 text-[11px] text-[color:var(--app-muted)]">
                    {googleInsights?.note || "Connect Search Console / GA4 from Integrations."}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {(googleInsights?.connections || []).map((c) => (
                      <span
                        key={c.provider}
                        className="crm-chip-3d rounded-full border border-[color:var(--app-border)] bg-[var(--app-soft)] px-2.5 py-1 text-[11px]"
                      >
                        {c.provider.replaceAll("_", " ")} · {c.status}
                      </span>
                    ))}
                  </div>
                </CrmPanel>
                {(googleInsights?.insights || []).map((row) => {
                  const payload = row.payload as {
                    queries?: Array<{ query: string; clicks: number; impressions: number }>
                    ga4?: { sessions: number; users: number; conversions: number }
                  }
                  return (
                    <CrmPanel key={`${row.provider}-${row.metric_key}`} tint="dark" className="p-3">
                      <p className="text-[12px] font-semibold">
                        {row.provider} · {row.metric_key}
                      </p>
                      {payload.queries ? (
                        <ul className="mt-2 space-y-1">
                          {payload.queries.map((q) => (
                            <li key={q.query} className="flex justify-between gap-2 text-[11px] text-[color:var(--app-muted)]">
                              <span>{q.query}</span>
                              <span>
                                {q.clicks} clicks · {q.impressions} impr.
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                      {payload.ga4 ? (
                        <p className="mt-2 text-[11px] text-[color:var(--app-muted)]">
                          Sessions {payload.ga4.sessions} · Users {payload.ga4.users} · Conversions{" "}
                          {payload.ga4.conversions}
                        </p>
                      ) : null}
                    </CrmPanel>
                  )
                })}
              </div>
            ) : null}

            {settingsTab === "audit" ? (
              <CrmPanel tint="dark" className="p-3">
                <h2 className="text-[13px] font-semibold">Audit log</h2>
                <p className="mt-1 text-[11px] text-[color:var(--app-muted)]">
                  Everything the agent sent, posted, connected or changed.
                </p>
                {auditLogs.length === 0 ? (
                  <p className="py-6 text-[12px] text-[color:var(--app-muted)]">No audit events yet. Connect an integration to start.</p>
                ) : (
                  <ul className="mt-3 space-y-2">
                    {auditLogs.map((log) => (
                      <li key={log.id} className="crm-chip-3d rounded-xl border border-[color:var(--app-border)] bg-[var(--app-soft)] px-3 py-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-[12px] font-semibold">{log.summary}</p>
                          <span className="rounded-full bg-[var(--app-chip)] px-1.5 py-0.5 text-[9px] font-semibold text-[var(--app-chip-ink)]">
                            {log.action}
                          </span>
                        </div>
                        <p className="mt-1 text-[10px] text-[color:var(--app-faint)]">
                          {log.actor_type}
                          {log.channel ? ` · ${log.channel}` : ""} · {fmtWhen(log.created_at)}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </CrmPanel>
            ) : null}
          </div>
        ) : null}

        {nav === "replies" ? (
          <div className="space-y-2.5">
            <div>
              <h1 className="text-xl font-semibold tracking-tight">Replies</h1>
              <p className="text-[12px] text-[color:var(--app-muted)]">
                What came back — inbound WhatsApp / email / social after sequences run. STOP opt-out is enforced.
              </p>
            </div>
            <CrmPanel tint="dark" className="p-3">
              {inboxMessages.length === 0 ? (
                <p className="py-8 text-[12px] text-[color:var(--app-muted)]">
                  No messages yet. Simulate inbound:{" "}
                  <code className="text-[11px]">POST /api/crm/webhooks/whatsapp?org=YOUR_ORG&amp;dev=1</code>
                </p>
              ) : (
                <ul className="space-y-2">
                  {inboxMessages.map((msg) => (
                    <li key={msg.id} className="crm-chip-3d rounded-xl border border-[color:var(--app-border)] bg-[var(--app-soft)] px-3 py-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[12px] font-semibold">
                          {msg.contact_name || msg.organisation_name || "Unknown"}
                        </p>
                        <span className="rounded-full bg-[var(--app-chip)] px-1.5 py-0.5 text-[9px] font-semibold uppercase text-[var(--app-chip-ink)]">
                          {msg.channel} · {msg.direction}
                        </span>
                        <span className="text-[10px] text-[color:var(--app-faint)]">{fmtWhen(msg.created_at)}</span>
                      </div>
                      <p className="mt-1 text-[12px] text-[color:var(--app-muted)]">
                        {msg.template_name ? `[${msg.template_name}] ` : ""}
                        {msg.body_text || msg.status}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </CrmPanel>
          </div>
        ) : null}

        {nav === "pipeline" ? (
          <div className="space-y-3">
            <div>
              <h1 className="text-xl font-semibold tracking-tight">Pipeline</h1>
              <p className="text-[12px] text-[color:var(--app-muted)]">
                Where the deal is — stages fed by leads after sequences and replies.
              </p>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
              {PIPELINE_STAGES.map((stage) => {
                const stageLeads = leads.filter((l) => l.stage === stage)
                const overviewCount = overview?.stages?.find((s) => s.stage === stage)?.count
                const count = overviewCount ?? stageLeads.length
                return (
                  <CrmPanel key={stage} tint="dark" className="p-3">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--app-faint)]">
                      {stage.replace(/_/g, " ")}
                    </p>
                    <p className="mt-1 text-2xl font-semibold tabular-nums">{count}</p>
                    <ul className="mt-2 space-y-1">
                      {stageLeads.slice(0, 3).map((lead) => (
                        <li key={lead.id} className="truncate text-[11px] text-[color:var(--app-muted)]">
                          {lead.organisation_name}
                        </li>
                      ))}
                      {stageLeads.length === 0 ? (
                        <li className="text-[11px] text-[color:var(--app-faint)]">No leads here yet</li>
                      ) : null}
                    </ul>
                  </CrmPanel>
                )
              })}
            </div>
            <CrmPanel tint="glass" className="p-3">
              <p className="text-[12px] text-[color:var(--app-muted)]">
                Next: drag leads between stages, and auto-move on reply / meeting booked from Sequences.
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" onClick={() => setNav("leads")} className="text-[12px] font-medium text-[#f04420]">
                  Open leads
                </button>
                <button type="button" onClick={() => setNav("sequences")} className="text-[12px] font-medium text-[#f04420]">
                  Open sequences
                </button>
              </div>
            </CrmPanel>
          </div>
        ) : null}

        {nav === "analytics" ? (
          <div className="space-y-3">
            <div>
              <h1 className="text-xl font-semibold tracking-tight">Analytics</h1>
              <p className="text-[12px] text-[color:var(--app-muted)]">
                What’s working — proof from the loop: leads in, sequences out, replies back, deals moving.
              </p>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
              {[
                { label: "Leads (who)", value: metrics?.total_leads ?? leads.length, go: "leads" as const },
                {
                  label: "Follow-ups active",
                  value: metrics?.active_followups ?? 0,
                  go: "sequences" as const,
                },
                { label: "Emails sent", value: metrics?.emails_logged ?? 0, go: "today" as const },
                { label: "Replies logged", value: inboxMessages.length, go: "replies" as const },
              ].map((card) => (
                <button
                  key={card.label}
                  type="button"
                  onClick={() => setNav(card.go)}
                  className="rounded-[1.25rem] bg-[var(--app-card)] p-4 text-left transition-colors hover:bg-[var(--app-hover)]"
                >
                  <p className="text-[11px] text-[color:var(--app-faint)]">{card.label}</p>
                  <p className="mt-1 text-2xl font-semibold tabular-nums">{card.value}</p>
                </button>
              ))}
            </div>
            <CrmPanel tint="dark" className="p-4">
              <h2 className="text-sm font-semibold">Stage mix</h2>
              <div className="mt-3 space-y-2">
                {(overview?.stages || []).length === 0 ? (
                  <p className="text-[12px] text-[color:var(--app-muted)]">No stage data yet — add leads to start the loop.</p>
                ) : (
                  (overview?.stages || []).map((row) => {
                    const max = Math.max(1, ...(overview?.stages || []).map((s) => s.count))
                    return (
                      <div key={row.stage}>
                        <div className="mb-1 flex justify-between text-[11px]">
                          <span className="capitalize text-[color:var(--app-muted)]">{row.stage.replace(/_/g, " ")}</span>
                          <span className="tabular-nums">{row.count}</span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-[var(--app-soft-2)]">
                          <div
                            className="h-full rounded-full bg-[#f04420]"
                            style={{ width: `${Math.max(6, (row.count / max) * 100)}%` }}
                          />
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            </CrmPanel>
          </div>
        ) : null}
      </SalesAgentShell>
    </div>
  )
}
