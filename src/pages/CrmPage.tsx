import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react"
import { useSearchParams } from "react-router-dom"
import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  LoaderCircle,
  Mail,
  Map as MapIcon,
  Pencil,
  Plus,
  Search,
  SkipForward,
  Sparkles,
  StickyNote,
  Trash2,
  Upload,
  X,
} from "lucide-react"
import { AppLoader } from "../components/app/AppLoader"
import { CrmPanel, CrmStage } from "../components/crm/CrmChrome"
import { AgentFlowStrip } from "../components/crm/AgentFlowStrip"
import { NewSequenceModal } from "../components/crm/sequence/NewSequenceModal"
import { SequenceBuilder } from "../components/crm/sequence/SequenceBuilder"
import { PluginsMarketplace } from "../components/crm/PluginsMarketplace"
import { SalesAgentShell, type SalesNav } from "../components/crm/SalesAgentShell"
import { Seo } from "../components/Seo"
import { cn } from "../lib/cn"
import {
  blankGraph,
  graphFromOutreachPlan,
  normalizeGraph,
  type SequenceGraph,
} from "../lib/sequence-graph"
import {
  getStoredUser,
  inviteUser,
  listOrgMembers,
  removeOrgMember,
  resendInvite,
  updateOrgMember,
  type OrgMember,
} from "../lib/auth-client"
import { site } from "../data/site"
import {
  EMPTY_WORKSPACE_BRANDING,
  fetchWorkspaceProfile,
  getActiveWorkspace,
  saveWorkspaceProfile,
  WORKSPACE_CHANGE_EVENT,
  type WorkspaceBranding,
} from "../lib/workspaces"

function defaultsFromSite(slug: string): Partial<WorkspaceBranding> {
  if (!/zebiryo/i.test(slug)) return {}
  const phone = site.phone
    ? site.phone.replace(/^(\d{5})(\d{5})$/, "$1 $2")
    : ""
  return {
    website: site.url || "",
    email: site.email || "",
    phone,
    city: site.city || "",
    state: site.region || "",
    country: site.country || "",
    tagline: site.legalName || "",
    about: site.description || "",
  }
}

function mergeBranding(
  ...parts: Array<Partial<WorkspaceBranding> | null | undefined>
): WorkspaceBranding {
  const merged = { ...EMPTY_WORKSPACE_BRANDING }
  for (const part of parts) {
    if (!part) continue
    for (const key of Object.keys(EMPTY_WORKSPACE_BRANDING) as Array<keyof WorkspaceBranding>) {
      const next = String(part[key] || "").trim()
      if (next && !String(merged[key] || "").trim()) merged[key] = next
    }
  }
  return merged
}
import {
  bulkRowsToPayload,
  downloadLeadBulkTemplate,
  parseLeadBulkFile,
  resolveBulkPreview,
  type LeadBulkResolvedRow,
} from "../lib/lead-bulk"

const SALES_NAV: SalesNav[] = [
  "leads",
  "plans",
  "sequences",
  "replies",
  "pipeline",
  "analytics",
  "today",
  "approvals",
  "calendar",
  "streams",
  "notepad",
  "plugins",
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
  if (value === "integrations") return "plugins"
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
  stream_id?: string | null
  stream_name?: string | null
  stage: string
  status?: string | null
  contact_name: string | null
  contact_email: string | null
  contact_phone?: string | null
  created_at?: string
  next_job: {
    id: string
    scheduled_at: string
    status: string
    prompt_key: string | null
  } | null
}

type OrgStream = {
  id: string
  name: string
  description: string | null
  sort_order: number
  is_active: boolean
}

type NotepadNote = {
  id: string
  kind: "scratch" | "sticky"
  title: string | null
  body: string
  color: string
  is_sticky: boolean
  is_active: boolean
  sort_order: number
  created_at?: string
  updated_at?: string
}

const STICKY_COLORS = [
  { value: "yellow", bg: "#f6e7a1", ink: "#5c4a12" },
  { value: "peach", bg: "#f5c9b0", ink: "#6b341f" },
  { value: "mint", bg: "#c8e6d5", ink: "#1c4a34" },
  { value: "lilac", bg: "#ddd0ef", ink: "#3d2f55" },
  { value: "cream", bg: "#f0e6d4", ink: "#4a3d2c" },
  { value: "sky", bg: "#c5dff5", ink: "#1e3f5c" },
] as const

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
  vendor?: string
  kind?: string
  oauth: boolean
  phase: number
  status: string
  connected: boolean
  comingSoon?: boolean
  oauthRedirect?: boolean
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
  authMode?: "oauth_redirect" | "credentials"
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
  streamId: "all",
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
  const orgSlug = (ws.slug || ws.id || "").trim()
  if (!orgSlug) {
    throw new Error("Select a workspace before loading CRM data")
  }
  const [base, existing = ""] = path.split("?")
  const params = new URLSearchParams(existing)
  params.set("org", orgSlug)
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
  const [leadsTotal, setLeadsTotal] = useState(0)
  const [leadsLimitMode, setLeadsLimitMode] = useState<"200" | "all">("200")
  const leadsLimitModeRef = useRef<"200" | "all">("200")
  const [leadsLoadingMore, setLeadsLoadingMore] = useState(false)
  const [agentBriefing, setAgentBriefing] = useState("")
  const [agentBriefingLoading, setAgentBriefingLoading] = useState(false)
  const [agentBriefingMeta, setAgentBriefingMeta] = useState("")
  const [leadsTab, setLeadsTab] = useState<"list" | "add" | "bulk">("list")
  const [leadStreamFilter, setLeadStreamFilter] = useState<"all" | "unassigned" | string>("all")
  const [editingLeadId, setEditingLeadId] = useState<string | null>(null)
  const [viewingLead, setViewingLead] = useState<Lead | null>(null)
  const [leadActionBusy, setLeadActionBusy] = useState<string | null>(null)
  const [bulkBusy, setBulkBusy] = useState(false)
  const [bulkProgress, setBulkProgress] = useState<{ done: number; total: number } | null>(null)
  const [bulkPreview, setBulkPreview] = useState<LeadBulkResolvedRow[]>([])
  const [bulkConfirmOpen, setBulkConfirmOpen] = useState(false)
  const [bulkResult, setBulkResult] = useState<{
    created: number
    failed: number
    errors: Array<{ row: number; company?: string; error: string }>
  } | null>(null)
  const [jobs, setJobs] = useState<Job[]>([])
  const [activities, setActivities] = useState<Activity[]>([])
  const [form, setForm] = useState(emptyForm)
  const [ask, setAsk] = useState("")
  const [askBusy, setAskBusy] = useState(false)
  const [askAnswer, setAskAnswer] = useState("")
  const [askError, setAskError] = useState("")
  const [askMeta, setAskMeta] = useState("")
  const [leadPlanOpen, setLeadPlanOpen] = useState(false)
  const [leadPlanBusy, setLeadPlanBusy] = useState(false)
  const [leadPlanError, setLeadPlanError] = useState("")
  const [leadPlanMeta, setLeadPlanMeta] = useState("")
  const [leadPlan, setLeadPlan] = useState<{
    summary: string
    scheduleNote: string
    sendTime: string
    timezoneHint: string
    nextAction: string
    steps: Array<{
      day: number
      title: string
      channel: string
      subject: string
      body: string
    }>
  } | null>(null)
  const [leadPlanSource, setLeadPlanSource] = useState("")
  const [leadPlanSequenceName, setLeadPlanSequenceName] = useState("")
  const [leadPlanSaving, setLeadPlanSaving] = useState(false)
  const [leadPlanSaveNotice, setLeadPlanSaveNotice] = useState("")
  const [leadPlanLead, setLeadPlanLead] = useState<{
    id: string
    organisation_name?: string | null
    contact_name?: string | null
    stream_name?: string | null
  } | null>(null)
  const [savedPlans, setSavedPlans] = useState<
    Array<{
      id: string
      title: string
      summary: string
      status: string
      sequenceName?: string
      sequenceId?: string
      updatedAt?: string
      lead: {
        id: string
        organisation_name?: string
        contact_name?: string
        stream_name?: string
      }
      plan: {
        summary: string
        scheduleNote: string
        sendTime: string
        timezoneHint: string
        nextAction: string
        steps: Array<{
          day: number
          title: string
          channel: string
          subject: string
          body: string
        }>
      }
    }>
  >([])
  const [savedPlansChart, setSavedPlansChart] = useState<{
    total: number
    byStatus: Record<string, number>
    byChannel: Record<string, number>
    stepDays: Record<string, number>
  } | null>(null)
  const [savedPlansLoading, setSavedPlansLoading] = useState(false)
  const [selectedSavedPlanId, setSelectedSavedPlanId] = useState<string | null>(null)
  const [selectedPlanStepIndex, setSelectedPlanStepIndex] = useState(0)
  const [plansListQuery, setPlansListQuery] = useState("")
  const [planStepPreviewOpen, setPlanStepPreviewOpen] = useState(true)
  const [createPlanOpen, setCreatePlanOpen] = useState(false)
  const [createPlanQuery, setCreatePlanQuery] = useState("")
  const [planApproving, setPlanApproving] = useState(false)
  const [planDefaultPrompt, setPlanDefaultPrompt] = useState<{
    planId: string
    leadId: string
    leadName: string
    sequenceId: string
    sequenceName: string
  } | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [sendingId, setSendingId] = useState<string | null>(null)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [oauthFail, setOauthFail] = useState<{
    code: string
    description: string
    provider: string
  } | null>(null)
  const [selectedSequenceId, setSelectedSequenceId] = useState("")
  const [draftName, setDraftName] = useState("")
  const [sequenceLoading, setSequenceLoading] = useState(false)
  const [sequenceGraph, setSequenceGraph] = useState<SequenceGraph>(() => blankGraph())
  const [sequenceGraphKey, setSequenceGraphKey] = useState(0)
  const [sequencePlaybooks, setSequencePlaybooks] = useState<SequenceRow[]>([])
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
  const [workspaceProfileLoading, setWorkspaceProfileLoading] = useState(false)
  const [workspaceProfileBusy, setWorkspaceProfileBusy] = useState(false)
  const [workspaceProfileError, setWorkspaceProfileError] = useState("")
  const [workspaceProfileNotice, setWorkspaceProfileNotice] = useState("")
  const [workspaceNameDraft, setWorkspaceNameDraft] = useState("")
  const [workspaceTimezone, setWorkspaceTimezone] = useState("Asia/Kolkata")
  const [workspaceBranding, setWorkspaceBranding] = useState<WorkspaceBranding>(EMPTY_WORKSPACE_BRANDING)
  const [settingsSection, setSettingsSection] = useState<"app" | "integrations">("app")
  const [settingsTab, setSettingsTab] = useState<
    "general" | "audit" | "integrations" | "whatsapp" | "forms" | "social" | "google"
  >("general")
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
  const [pluginsSearch, setPluginsSearch] = useState("")
  const [connectSchema, setConnectSchema] = useState<ConnectSchema | null>(null)
  const [connectValues, setConnectValues] = useState<Record<string, string>>({})
  const [connectError, setConnectError] = useState("")
  const [members, setMembers] = useState<OrgMember[]>([])
  const [membersLoading, setMembersLoading] = useState(false)
  const [streams, setStreams] = useState<OrgStream[]>([])
  const [streamsLoading, setStreamsLoading] = useState(false)
  const [streamName, setStreamName] = useState("")
  const [streamDescription, setStreamDescription] = useState("")
  const [streamBusy, setStreamBusy] = useState(false)
  const [editingStreamId, setEditingStreamId] = useState<string | null>(null)
  const [notepadLoading, setNotepadLoading] = useState(false)
  const [notepadBusy, setNotepadBusy] = useState(false)
  const [stickyEnabled, setStickyEnabled] = useState(true)
  const [scratchBody, setScratchBody] = useState("")
  const [scratchSaving, setScratchSaving] = useState(false)
  const [stickyNotes, setStickyNotes] = useState<NotepadNote[]>([])
  const [noteDraft, setNoteDraft] = useState({ title: "", body: "", color: "yellow" })
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null)
  const scratchSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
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

  const refresh = useCallback(async (opts?: { leadsLimit?: "200" | "all" }) => {
    const leadsLimit = opts?.leadsLimit || leadsLimitModeRef.current
    setLoading(true)
    setError("")
    try {
      const [overviewRes, leadsRes, jobsRes, activityRes] = await Promise.all([
        api<{ ok: true } & Overview>(orgPath("/api/crm/overview")),
        api<{ ok: true; leads: Lead[]; total?: number; truncated?: boolean }>(
          orgPath("/api/crm/leads", { limit: leadsLimit }),
        ),
        api<{ ok: true; jobs: Job[] }>(orgPath("/api/crm/jobs", { status: "pending" })),
        api<{ ok: true; activities: Activity[] }>(orgPath("/api/crm/activity", { limit: "20" })),
      ])
      setOverview(overviewRes)
      setLeads(leadsRes.leads)
      setLeadsTotal(Number(leadsRes.total ?? leadsRes.leads.length))
      leadsLimitModeRef.current = leadsLimit
      setLeadsLimitMode(leadsLimit)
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

  async function loadAllLeads() {
    setLeadsLoadingMore(true)
    setError("")
    try {
      const leadsRes = await api<{ ok: true; leads: Lead[]; total?: number }>(
        orgPath("/api/crm/leads", { limit: "all" }),
      )
      setLeads(leadsRes.leads)
      setLeadsTotal(Number(leadsRes.total ?? leadsRes.leads.length))
      leadsLimitModeRef.current = "all"
      setLeadsLimitMode("all")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load all leads")
    } finally {
      setLeadsLoadingMore(false)
    }
  }

  useEffect(() => {
    void refresh()
  }, [refresh])

  useEffect(() => {
    function onWorkspaceChange() {
      setOverview(null)
      setLeads([])
      setLeadsTotal(0)
      leadsLimitModeRef.current = "200"
      setLeadsLimitMode("200")
      setJobs([])
      setActivities([])
      setSelectedSequenceId("")
      setSequencePlaybooks([])
      setSequenceGraphKey(0)
      setIntegrations([])
      setAuditLogs([])
      setWaTemplates([])
      setFormEndpoints([])
      setSocialPosts([])
      setInboxMessages([])
      setGoogleInsights(null)
      setSavedPlans([])
      setSavedPlansChart(null)
      setSelectedSavedPlanId(null)
      setNotice("")
      setError("")
      void refresh({ leadsLimit: "200" })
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
    }>(orgPath("/api/crm/sequences", { id: selectedSequenceId, action: "graph" }))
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
        setSequenceGraphKey((k) => k + 1)
      })
      .catch((err) => {
        if (cancelled) return
        setError(err instanceof Error ? err.message : "Could not load sequence")
        setSequenceGraph(blankGraph())
        setSequenceGraphKey((k) => k + 1)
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
      if (data.sequences?.length) setSequencePlaybooks(data.sequences)
      if (!selectedSequenceId && data.sequences?.[0]?.id) {
        setSequenceLoading(true)
        setSelectedSequenceId(data.sequences[0].id)
      }
    })
  }, [nav, selectedSequenceId])

  function onSelectSequencePlaybook(id: string) {
    if (!id || id === selectedSequenceId) return
    setSequenceLoading(true)
    setSequenceTestLog([])
    setSelectedSequenceId(id)
  }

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
      setSequenceLoading(true)
      setSequencePlaybooks((rows) => {
        const next = [...rows]
        if (!next.some((s) => s.id === created.sequence.id)) {
          next.unshift({
            id: created.sequence.id,
            name: created.sequence.name,
            is_default: false,
            step_count: created.graph?.nodes?.filter((n) => n.type === "email" || n.type === "whatsapp").length,
          })
        }
        return next
      })
      setSelectedSequenceId(created.sequence.id)
      setDraftName(created.sequence.name)
      setSequenceGraph(normalizeGraph(created.graph))
      setSequenceGraphKey((k) => k + 1)
      setSequenceLoading(false)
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
        orgPath("/api/crm/sequences", { id: selectedSequenceId, action: "duplicate" }),
        { method: "POST", body: "{}" },
      )
      setSequenceLoading(true)
      setSequencePlaybooks((rows) => [
        {
          id: created.sequence.id,
          name: created.sequence.name,
          is_default: false,
          step_count: created.graph?.nodes?.filter((n) => n.type === "email" || n.type === "whatsapp").length,
        },
        ...rows,
      ])
      setSelectedSequenceId(created.sequence.id)
      setDraftName(created.sequence.name)
      setSequenceGraph(normalizeGraph(created.graph))
      setSequenceGraphKey((k) => k + 1)
      setSequenceLoading(false)
      setNotice(`Duplicated as “${created.sequence.name}”`)
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not duplicate")
    }
  }

  async function onDeleteSequence() {
    if (!selectedSequenceId) return
    try {
      const removedId = selectedSequenceId
      await api(orgPath("/api/crm/sequences", { id: removedId, action: "delete" }), {
        method: "POST",
        body: "{}",
      })
      setSequencePlaybooks((rows) => rows.filter((s) => s.id !== removedId))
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
    if (nav !== "settings" && nav !== "plugins" && nav !== "replies" && nav !== "analytics") return
    if (nav === "settings" || nav === "plugins") void refreshIntegrations()
    if (nav !== "plugins") void refreshChannels()
  }, [nav, refreshIntegrations, refreshChannels])

  useEffect(() => {
    const connected = searchParams.get("connected")
    if (!connected) return
    setNotice(`${connected.replace(/_/g, " ")} connected via Google.`)
    setNav("plugins")
    void refreshIntegrations()
    setSearchParams(
      (prev) => {
        const params = new URLSearchParams(prev)
        params.delete("connected")
        if (!params.get("nav")) params.set("nav", "plugins")
        return params
      },
      { replace: true },
    )
  }, [searchParams, setSearchParams, setNav, refreshIntegrations])

  useEffect(() => {
    const oauthError = searchParams.get("oauth_error")
    if (!oauthError) return
    setOauthFail({
      code: oauthError,
      description: searchParams.get("oauth_error_description") || "",
      provider: searchParams.get("oauth_provider") || "gmail",
    })
    setNav("plugins")
    setSearchParams(
      (prev) => {
        const params = new URLSearchParams(prev)
        params.delete("oauth_error")
        params.delete("oauth_error_description")
        params.delete("oauth_provider")
        if (!params.get("nav")) params.set("nav", "plugins")
        return params
      },
      { replace: true },
    )
  }, [searchParams, setSearchParams, setNav])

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

  const refreshStreams = useCallback(async () => {
    setStreamsLoading(true)
    setError("")
    try {
      const data = await api<{ ok: true; streams: OrgStream[] }>(orgPath("/api/crm/streams"))
      setStreams(data.streams || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load streams")
      setStreams([])
    } finally {
      setStreamsLoading(false)
    }
  }, [])

  useEffect(() => {
    if (nav !== "streams" && nav !== "leads" && nav !== "settings" && nav !== "sequences") return
    void refreshStreams()
  }, [nav, refreshStreams])

  const seedWorkspaceProfileLocal = useCallback(() => {
    const ws = getActiveWorkspace()
    const slug = ws.slug || ws.id || ""
    if (!slug) return
    setWorkspaceNameDraft((current) => current.trim() || ws.name || slug)
    setWorkspaceTimezone((current) => current.trim() || ws.timezone || "Asia/Kolkata")
    setWorkspaceBranding((current) =>
      mergeBranding(current, {
        logoUrl: ws.logoUrl || "",
        website: ws.websiteUrl || "",
      }, defaultsFromSite(slug)),
    )
  }, [])

  const refreshWorkspaceProfile = useCallback(async () => {
    seedWorkspaceProfileLocal()
    setWorkspaceProfileLoading(true)
    setWorkspaceProfileError("")
    try {
      const profile = await fetchWorkspaceProfile()
      const ws = getActiveWorkspace()
      const slug = profile.slug || ws.slug || ws.id || ""
      setWorkspaceNameDraft(profile.name || ws.name || slug)
      setWorkspaceTimezone(profile.timezone || ws.timezone || "Asia/Kolkata")
      setWorkspaceBranding(
        mergeBranding(
          profile.branding,
          {
            logoUrl: ws.logoUrl || "",
            website: ws.websiteUrl || "",
          },
          defaultsFromSite(slug),
        ),
      )
    } catch (err) {
      seedWorkspaceProfileLocal()
      setWorkspaceProfileError(err instanceof Error ? err.message : "Could not load workspace info")
    } finally {
      setWorkspaceProfileLoading(false)
    }
  }, [seedWorkspaceProfileLocal])

  useEffect(() => {
    if (nav !== "settings" || settingsTab !== "general") return
    void refreshWorkspaceProfile()
  }, [nav, settingsTab, refreshWorkspaceProfile])

  useEffect(() => {
    if (nav !== "settings" || settingsTab !== "general") return
    function onWorkspaceChange() {
      void refreshWorkspaceProfile()
    }
    window.addEventListener(WORKSPACE_CHANGE_EVENT, onWorkspaceChange)
    return () => window.removeEventListener(WORKSPACE_CHANGE_EVENT, onWorkspaceChange)
  }, [nav, settingsTab, refreshWorkspaceProfile])

  async function onSaveWorkspaceProfile(event: FormEvent) {
    event.preventDefault()
    setWorkspaceProfileBusy(true)
    setWorkspaceProfileError("")
    setWorkspaceProfileNotice("")
    try {
      const profile = await saveWorkspaceProfile({
        name: workspaceNameDraft,
        timezone: workspaceTimezone,
        branding: workspaceBranding,
      })
      setWorkspaceNameDraft(profile.name)
      setWorkspaceTimezone(profile.timezone)
      setWorkspaceBranding({ ...EMPTY_WORKSPACE_BRANDING, ...profile.branding })
      setWorkspaceProfileNotice("Workspace info saved")
    } catch (err) {
      setWorkspaceProfileError(err instanceof Error ? err.message : "Could not save workspace info")
    } finally {
      setWorkspaceProfileBusy(false)
    }
  }

  function onWorkspaceLogoFile(file: File | null) {
    if (!file) return
    if (!file.type.startsWith("image/")) {
      setWorkspaceProfileError("Choose an image file (PNG, JPG, WebP, or SVG)")
      return
    }
    if (file.size > 480_000) {
      setWorkspaceProfileError("Logo must be under 480KB")
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : ""
      if (!result.startsWith("data:image/")) {
        setWorkspaceProfileError("Could not read logo file")
        return
      }
      setWorkspaceBranding((c) => ({ ...c, logoUrl: result }))
      setWorkspaceProfileError("")
      setWorkspaceProfileNotice("")
    }
    reader.onerror = () => setWorkspaceProfileError("Could not read logo file")
    reader.readAsDataURL(file)
  }

  const refreshNotepad = useCallback(async () => {
    setNotepadLoading(true)
    setError("")
    try {
      const data = await api<{
        ok: true
        stickyEnabled: boolean
        scratch: NotepadNote | null
        notes: NotepadNote[]
      }>(orgPath("/api/crm/notes"))
      setStickyEnabled(data.stickyEnabled !== false)
      setScratchBody(data.scratch?.body || "")
      setStickyNotes(data.notes || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load notepad")
      setStickyNotes([])
    } finally {
      setNotepadLoading(false)
    }
  }, [])

  useEffect(() => {
    if (nav !== "notepad") return
    void refreshNotepad()
  }, [nav, refreshNotepad])

  useEffect(() => {
    return () => {
      if (scratchSaveTimer.current) clearTimeout(scratchSaveTimer.current)
    }
  }, [])

  useEffect(() => {
    if (!notice) return
    const t = window.setTimeout(() => setNotice(""), 6000)
    return () => window.clearTimeout(t)
  }, [notice])

  useEffect(() => {
    if (!error) return
    const t = window.setTimeout(() => setError(""), 9000)
    return () => window.clearTimeout(t)
  }, [error])

  function queueScratchSave(body: string) {
    setScratchBody(body)
    if (scratchSaveTimer.current) clearTimeout(scratchSaveTimer.current)
    scratchSaveTimer.current = setTimeout(() => {
      void (async () => {
        setScratchSaving(true)
        try {
          await api(orgPath("/api/crm/notes", { action: "scratch" }), {
            method: "POST",
            body: JSON.stringify({ body }),
          })
        } catch (err) {
          setError(err instanceof Error ? err.message : "Could not save scratch pad")
        } finally {
          setScratchSaving(false)
        }
      })()
    }, 700)
  }

  async function onToggleStickyMode() {
    const next = !stickyEnabled
    setStickyEnabled(next)
    setNotepadBusy(true)
    setError("")
    try {
      await api(orgPath("/api/crm/notes", { action: "settings" }), {
        method: "POST",
        body: JSON.stringify({ stickyEnabled: next }),
      })
      setNotice(next ? "Sticky notes enabled" : "Sticky notes disabled")
    } catch (err) {
      setStickyEnabled(!next)
      setError(err instanceof Error ? err.message : "Could not update sticky setting")
    } finally {
      setNotepadBusy(false)
    }
  }

  async function onSaveStickyNote(event: FormEvent) {
    event.preventDefault()
    if (!noteDraft.title.trim() && !noteDraft.body.trim()) {
      setError("Add a title or note body")
      return
    }
    setNotepadBusy(true)
    setError("")
    setNotice("")
    try {
      if (editingNoteId) {
        await api(orgPath("/api/crm/notes", { id: editingNoteId }), {
          method: "PATCH",
          body: JSON.stringify({
            title: noteDraft.title,
            body: noteDraft.body,
            color: noteDraft.color,
            isSticky: true,
          }),
        })
        setNotice("Sticky updated")
      } else {
        await api(orgPath("/api/crm/notes"), {
          method: "POST",
          body: JSON.stringify({
            title: noteDraft.title,
            body: noteDraft.body,
            color: noteDraft.color,
            isSticky: true,
            sortOrder: stickyNotes.length,
          }),
        })
        setNotice("Sticky added")
      }
      setNoteDraft({ title: "", body: "", color: "yellow" })
      setEditingNoteId(null)
      await refreshNotepad()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save note")
    } finally {
      setNotepadBusy(false)
    }
  }

  function startEditSticky(note: NotepadNote) {
    setEditingNoteId(note.id)
    setNoteDraft({
      title: note.title || "",
      body: note.body || "",
      color: note.color || "yellow",
    })
  }

  async function onToggleNoteActive(note: NotepadNote) {
    setNotepadBusy(true)
    setError("")
    try {
      await api(orgPath("/api/crm/notes", { id: note.id }), {
        method: "PATCH",
        body: JSON.stringify({ isActive: !note.is_active }),
      })
      await refreshNotepad()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update note")
    } finally {
      setNotepadBusy(false)
    }
  }

  async function onDeleteSticky(note: NotepadNote) {
    if (!window.confirm(`Delete sticky “${note.title || "Untitled"}”?`)) return
    setNotepadBusy(true)
    setError("")
    try {
      await api(orgPath("/api/crm/notes", { id: note.id }), { method: "DELETE" })
      if (editingNoteId === note.id) {
        setEditingNoteId(null)
        setNoteDraft({ title: "", body: "", color: "yellow" })
      }
      setNotice("Sticky deleted")
      await refreshNotepad()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete note")
    } finally {
      setNotepadBusy(false)
    }
  }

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

  async function onSaveStream(event: FormEvent) {
    event.preventDefault()
    setStreamBusy(true)
    setError("")
    setNotice("")
    try {
      if (editingStreamId) {
        await api(orgPath("/api/crm/streams", { id: editingStreamId }), {
          method: "PATCH",
          body: JSON.stringify({
            name: streamName,
            description: streamDescription || undefined,
          }),
        })
        setNotice("Stream updated")
      } else {
        await api(orgPath("/api/crm/streams"), {
          method: "POST",
          body: JSON.stringify({
            name: streamName,
            description: streamDescription || undefined,
            sortOrder: streams.length,
          }),
        })
        setNotice("Stream added")
      }
      setStreamName("")
      setStreamDescription("")
      setEditingStreamId(null)
      await refreshStreams()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save stream")
    } finally {
      setStreamBusy(false)
    }
  }

  function startEditStream(stream: OrgStream) {
    setEditingStreamId(stream.id)
    setStreamName(stream.name)
    setStreamDescription(stream.description || "")
    setError("")
  }

  async function onToggleStream(stream: OrgStream) {
    setStreamBusy(true)
    setError("")
    try {
      await api(orgPath("/api/crm/streams", { id: stream.id }), {
        method: "PATCH",
        body: JSON.stringify({ isActive: !stream.is_active }),
      })
      await refreshStreams()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update stream")
    } finally {
      setStreamBusy(false)
    }
  }

  async function onDeleteStream(stream: OrgStream) {
    if (!window.confirm(`Remove stream “${stream.name}”? Existing leads keep their history (stream cleared).`)) {
      return
    }
    setStreamBusy(true)
    setError("")
    try {
      await api(orgPath("/api/crm/streams", { id: stream.id }), { method: "DELETE" })
      if (editingStreamId === stream.id) {
        setEditingStreamId(null)
        setStreamName("")
        setStreamDescription("")
      }
      setNotice("Stream removed")
      await refreshStreams()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete stream")
    } finally {
      setStreamBusy(false)
    }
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
    const card = integrations.find((i) => i.provider === provider)
    if (card?.comingSoon || card?.status === "coming_soon") {
      setNotice(`${card.name} is coming soon — check Plugins later.`)
      return
    }
    setIntegrationBusy(provider)
    setConnectError("")
    setError("")
    try {
      // Claude-style: Gmail / Calendar always go to Google account chooser — never the paste-credentials form.
      const googleOneClick = provider === "gmail" || provider === "google_calendar"
      if (googleOneClick || card?.oauthRedirect) {
        try {
          const started = await api<{ ok: true; url: string }>(
            orgPath("/api/crm/oauth-google", {
              action: "start",
              provider,
              returnTo: "/crm?nav=plugins",
            }),
          )
          if (!started.url) throw new Error("OAuth URL missing")
          window.location.assign(started.url)
          return
        } catch (oauthErr) {
          const msg = oauthErr instanceof Error ? oauthErr.message : "Google OAuth failed"
          setError(
            `${msg} Add GOOGLE_OAUTH_CLIENT_ID and GOOGLE_OAUTH_CLIENT_SECRET to .env.local, set Google redirect URI to http://localhost:5173/api/crm/google-oauth-callback, then restart npm run dev.`,
          )
          return
        }
      }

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

  const filteredLeads = useMemo(() => {
    if (leadStreamFilter === "all") return leads
    if (leadStreamFilter === "unassigned") return leads.filter((l) => !l.stream_id)
    return leads.filter((l) => l.stream_id === leadStreamFilter)
  }, [leads, leadStreamFilter])

  const leadStreamFilterOptions = useMemo(() => {
    const active = streams.filter((s) => s.is_active)
    const counts = new Map<string, number>()
    let unassigned = 0
    for (const lead of leads) {
      if (!lead.stream_id) {
        unassigned += 1
        continue
      }
      counts.set(lead.stream_id, (counts.get(lead.stream_id) || 0) + 1)
    }
    return {
      unassigned,
      streams: active.map((s) => ({ ...s, count: counts.get(s.id) || 0 })),
    }
  }, [leads, streams])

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

  function resetLeadForm() {
    setEditingLeadId(null)
    setForm({
      ...emptyForm,
      sequenceId: overview?.sequence.id || "",
      streamId: "all",
    })
  }

  function startEditLead(lead: Lead) {
    setEditingLeadId(lead.id)
    setViewingLead(null)
    setForm({
      ...emptyForm,
      organisationName: lead.organisation_name || "",
      contactName: lead.contact_name || "",
      email: lead.contact_email || "",
      phone: lead.contact_phone || "",
      source: lead.source_channel || lead.source || "manual",
      sourceChannel: lead.source_channel || lead.source || "manual",
      sourceDetail: lead.source_detail || "",
      assignedUserId: lead.assigned_user_id || "",
      streamId: lead.stream_id || "all",
      notes: lead.notes || "",
      sequenceId: overview?.sequence.id || "",
      optedInWhatsapp: false,
    })
    setLeadsTab("add")
  }

  async function onViewLead(lead: Lead) {
    setLeadActionBusy(lead.id)
    setError("")
    try {
      const data = await api<{ ok: true; lead: Lead }>(orgPath("/api/crm/leads", { id: lead.id }))
      setViewingLead(data.lead)
    } catch (err) {
      setViewingLead(lead)
      setError(err instanceof Error ? err.message : "Could not load lead")
    } finally {
      setLeadActionBusy(null)
    }
  }

  async function onDeleteLead(lead: Lead) {
    if (!window.confirm(`Delete lead “${lead.organisation_name}”? This cannot be undone.`)) return
    setLeadActionBusy(lead.id)
    setError("")
    setNotice("")
    try {
      await api(orgPath("/api/crm/leads", { id: lead.id }), { method: "DELETE" })
      if (viewingLead?.id === lead.id) setViewingLead(null)
      if (editingLeadId === lead.id) resetLeadForm()
      setNotice("Lead deleted")
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete lead")
    } finally {
      setLeadActionBusy(null)
    }
  }

  async function onCreateLead(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setError("")
    setNotice("")
    try {
      const body = {
        ...form,
        sequenceId: form.sequenceId || overview?.sequence.id,
        sourceChannel: form.sourceChannel || form.source,
        sourceDetail: form.sourceDetail || undefined,
        assignedUserId: form.assignedUserId || undefined,
        streamId: form.streamId && form.streamId !== "all" ? form.streamId : "all",
        notes: form.notes || undefined,
        optedInWhatsapp: form.optedInWhatsapp,
        utmSource: form.utmSource || undefined,
        utmCampaign: form.utmCampaign || undefined,
      }

      if (editingLeadId) {
        await api(orgPath("/api/crm/leads", { id: editingLeadId }), {
          method: "PATCH",
          body: JSON.stringify(body),
        })
        setNotice("Lead updated")
        resetLeadForm()
        setLeadsTab("list")
      } else {
        const result = await api<{ ok: true; lead: { id: string }; jobsScheduled: number }>(
          orgPath("/api/crm/leads"),
          {
            method: "POST",
            body: JSON.stringify(body),
          },
        )
        resetLeadForm()
        setNotice(
          result.jobsScheduled
            ? `Lead saved. ${result.jobsScheduled} follow-ups scheduled — approve a draft or send now.`
            : "Lead saved.",
        )
        setLeadsTab("list")
      }
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : editingLeadId ? "Could not update lead" : "Could not create lead")
    } finally {
      setSaving(false)
    }
  }

  function onDownloadLeadTemplate() {
    const ws = getActiveWorkspace()
    downloadLeadBulkTemplate({
      workspaceName: ws.name || ws.slug,
      streams: streams.filter((s) => s.is_active).map((s) => ({ name: s.name, id: s.id, value: s.name })),
      users: members.map((m) => ({ id: m.id, name: m.name, email: m.email })),
    })
  }

  async function onBulkFileSelected(file: File | null) {
    if (!file) return
    setError("")
    setBulkResult(null)
    setBulkConfirmOpen(false)
    try {
      let streamList = streams.filter((s) => s.is_active)
      if (!streamList.length) {
        const data = await api<{ ok: true; streams: OrgStream[] }>(orgPath("/api/crm/streams"))
        const loaded = data.streams || []
        setStreams(loaded)
        streamList = loaded.filter((s) => s.is_active)
      }
      const buffer = await file.arrayBuffer()
      const rows = parseLeadBulkFile(buffer)
      if (!rows.length) throw new Error("No data rows found in the file")
      const resolved = resolveBulkPreview(
        rows,
        streamList.map((s) => ({ id: s.id, name: s.name })),
      )
      setBulkPreview(resolved)
      const fuzzy = resolved.filter((r) => r.streamMatches.some((m) => m.kind === "fuzzy")).length
      const unmatched = resolved.filter((r) => r.unmatchedHints.length).length
      const fromService = resolved.filter((r) => r.streamSource === "lead_service_also_pitch").length
      setNotice(
        `Preview ready: ${resolved.length} row(s)` +
          (fromService ? ` · ${fromService} used Lead Service/Also Pitch for stream` : "") +
          (fuzzy ? ` · ${fuzzy} fuzzy stream match(es)` : "") +
          (unmatched ? ` · ${unmatched} with unmatched stream hint(s)` : "") +
          ". Review, then confirm import.",
      )
    } catch (err) {
      setBulkPreview([])
      setError(err instanceof Error ? err.message : "Could not read spreadsheet")
    }
  }

  function onClearBulkPreview() {
    setBulkPreview([])
    setBulkConfirmOpen(false)
    setBulkResult(null)
    setError("")
    setNotice("Preview cleared — choose a file to upload again.")
  }

  function onRequestBulkConfirm() {
    if (!bulkPreview.length) {
      setError("Choose a filled template first")
      return
    }
    const missing = bulkPreview.filter((r) => !r.company)
    if (missing.length) {
      setError(`Company name is required (missing on row ${missing[0].row})`)
      return
    }
    setError("")
    setBulkConfirmOpen(true)
  }

  async function onConfirmBulkUpload() {
    if (!bulkPreview.length) return
    setBulkBusy(true)
    setError("")
    setNotice("")
    setBulkResult(null)
    const payloadRows = bulkRowsToPayload(bulkPreview)
    const chunkSize = 25
    const total = payloadRows.length
    let created = 0
    let failed = 0
    const errors: Array<{ row: number; company?: string; error: string }> = []
    setBulkProgress({ done: 0, total })
    try {
      for (let i = 0; i < payloadRows.length; i += chunkSize) {
        const chunk = payloadRows.slice(i, i + chunkSize)
        const result = await api<{
          ok: true
          created: number
          failed: number
          errors: Array<{ row: number; company?: string; error: string }>
        }>(orgPath("/api/crm/leads", { action: "bulk" }), {
          method: "POST",
          body: JSON.stringify({ leads: chunk, scheduleFollowups: true }),
        })
        created += result.created || 0
        failed += result.failed || 0
        if (result.errors?.length) errors.push(...result.errors)
        setBulkProgress({ done: Math.min(i + chunk.length, total), total })
      }
      setBulkConfirmOpen(false)
      setBulkResult({ created, failed, errors: errors.slice(0, 100) })
      setNotice(
        failed
          ? `Imported ${created} lead(s); ${failed} failed.`
          : `Imported ${created} lead(s).`,
      )
      if (created) {
        setBulkPreview([])
        await refresh()
      }
    } catch (err) {
      setBulkConfirmOpen(false)
      setBulkResult({ created, failed, errors: errors.slice(0, 100) })
      setError(
        err instanceof Error
          ? `Import stopped after ${created}/${total}: ${err.message}`
          : `Import stopped after ${created}/${total}`,
      )
    } finally {
      setBulkBusy(false)
      setBulkProgress(null)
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
    if (!id) return
    try {
      await api(orgPath("/api/crm/sequences", { id, action: "default" }), {
        method: "POST",
        body: "{}",
      })
      setSequencePlaybooks((rows) =>
        rows.map((s) => ({ ...s, is_default: s.id === id })),
      )
      setNotice("Workspace default sequence updated. New leads use this unless they have their own plan.")
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not set default sequence")
    }
  }

  const briefingBits = [
    metrics?.due_now ? `${metrics.due_now} follow-up${metrics.due_now === 1 ? "" : "s"} due now` : null,
    dueJobs[0]
      ? `${dueJobs[0].contact_name || dueJobs[0].organisation_name} is next (${dueJobs[0].prompt_key})`
      : null,
    emailsSent[0] ? `Last sent: ${emailsSent[0].summary}` : null,
  ].filter(Boolean)

  const refreshAgentBriefing = useCallback(async () => {
    setAgentBriefingLoading(true)
    try {
      const data = await api<{
        ok: true
        briefing: string
        usage?: { total_tokens?: number }
        source?: string
        cached?: boolean
      }>(orgPath("/api/crm/briefing"))
      setAgentBriefing(data.briefing || "")
      const tokens = Number(data.usage?.total_tokens || 0)
      const bits = [
        data.source === "openai" ? "AI" : "desk",
        data.cached ? "cached" : null,
        tokens > 0 ? `${tokens} tok` : null,
      ].filter(Boolean)
      setAgentBriefingMeta(bits.join(" · "))
    } catch {
      setAgentBriefing("")
      setAgentBriefingMeta("")
    } finally {
      setAgentBriefingLoading(false)
    }
  }, [])

  useEffect(() => {
    if (nav !== "today" || loading) return
    void refreshAgentBriefing()
  }, [nav, loading, refreshAgentBriefing])

  useEffect(() => {
    if (nav !== "today") return
    function onWorkspaceChange() {
      setAgentBriefing("")
      void refreshAgentBriefing()
    }
    window.addEventListener(WORKSPACE_CHANGE_EVENT, onWorkspaceChange)
    return () => window.removeEventListener(WORKSPACE_CHANGE_EVENT, onWorkspaceChange)
  }, [nav, refreshAgentBriefing])

  const briefingText =
    agentBriefing ||
    (briefingBits.length ? briefingBits.join(" · ") : "No urgent work yet. Add a lead, then approve a draft.")

  async function onAskAgent(event?: FormEvent) {
    event?.preventDefault()
    const question = ask.trim()
    if (!question || askBusy) return
    setAskBusy(true)
    setAskError("")
    setAskAnswer("")
    setAskMeta("")
    try {
      const data = await api<{
        ok: true
        answer: string
        source?: string
        usage?: { total_tokens?: number; reasoning_tokens?: number }
        context?: { matchCount?: number; dueCount?: number }
      }>(orgPath("/api/crm/ask"), {
        method: "POST",
        body: JSON.stringify({ question }),
      })
      setAskAnswer(data.answer || "")
      const bits = [
        data.source === "openai" ? "AI" : data.source === "rules_fallback" ? "desk fallback" : "desk",
        data.context?.matchCount != null ? `${data.context.matchCount} matches` : null,
        data.context?.dueCount != null ? `${data.context.dueCount} due` : null,
        data.usage?.total_tokens ? `${data.usage.total_tokens} tok` : null,
      ].filter(Boolean)
      setAskMeta(bits.join(" · "))
    } catch (err) {
      setAskError(err instanceof Error ? err.message : "Ask failed")
    } finally {
      setAskBusy(false)
    }
  }

  async function onAskLeadAgent(lead: Lead) {
    setLeadPlanLead({
      id: lead.id,
      organisation_name: lead.organisation_name,
      contact_name: lead.contact_name,
      stream_name: lead.stream_name,
    })
    setLeadPlanOpen(true)
    setLeadPlanBusy(true)
    setLeadPlanError("")
    setLeadPlan(null)
    setLeadPlanMeta("")
    setLeadPlanSource("")
    setLeadPlanSequenceName("")
    setLeadPlanSaveNotice("")
    try {
      const data = await api<{
        ok: true
        answer: string
        plan?: {
          summary: string
          scheduleNote: string
          sendTime: string
          timezoneHint: string
          nextAction: string
          steps: Array<{
            day: number
            title: string
            channel: string
            subject: string
            body: string
          }>
        }
        source?: string
        usage?: { total_tokens?: number }
        sequence?: { name?: string }
        lead?: {
          organisation_name?: string | null
          contact_name?: string | null
          stream_name?: string | null
        }
      }>(orgPath("/api/crm/ask", { action: "lead-plan" }), {
        method: "POST",
        body: JSON.stringify({ leadId: lead.id }),
      })
      if (data.plan) setLeadPlan(data.plan)
      setLeadPlanSource(data.source || "")
      setLeadPlanSequenceName(data.sequence?.name || "")
      if (data.lead) {
        setLeadPlanLead({
          id: lead.id,
          organisation_name: data.lead.organisation_name || lead.organisation_name,
          contact_name: data.lead.contact_name || lead.contact_name,
          stream_name: data.lead.stream_name || lead.stream_name,
        })
      }
      const bits = [
        data.source === "openai" ? "AI" : data.source === "rules_fallback" ? "desk fallback" : "desk",
        data.sequence?.name ? data.sequence.name : null,
        data.usage?.total_tokens ? `${data.usage.total_tokens} tok` : null,
      ].filter(Boolean)
      setLeadPlanMeta(bits.join(" · "))
    } catch (err) {
      setLeadPlanError(err instanceof Error ? err.message : "Could not build lead plan")
    } finally {
      setLeadPlanBusy(false)
    }
  }

  const loadSavedPlans = useCallback(async () => {
    setSavedPlansLoading(true)
    try {
      const data = await api<{
        ok: true
        plans: Array<{
          id: string
          title: string
          summary: string
          status: string
          sequenceName?: string
          sequenceId?: string
          updatedAt?: string
          lead: {
            id: string
            organisation_name?: string
            contact_name?: string
            stream_name?: string
          }
          plan: {
            summary: string
            scheduleNote: string
            sendTime: string
            timezoneHint: string
            nextAction: string
            steps: Array<{
              day: number
              title: string
              channel: string
              subject: string
              body: string
            }>
          }
        }>
        chart: {
          total: number
          byStatus: Record<string, number>
          byChannel: Record<string, number>
          stepDays: Record<string, number>
        }
      }>(orgPath("/api/crm/plans"))
      setSavedPlans(data.plans || [])
      setSavedPlansChart(data.chart || null)
      setSelectedSavedPlanId((prev) => {
        if (prev && (data.plans || []).some((p) => p.id === prev)) return prev
        setSelectedPlanStepIndex(0)
        setPlanStepPreviewOpen(true)
        return data.plans?.[0]?.id ?? null
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load plans")
    } finally {
      setSavedPlansLoading(false)
    }
  }, [])

  useEffect(() => {
    if (nav !== "plans") return
    void loadSavedPlans()
  }, [nav, loadSavedPlans])

  async function onSaveLeadPlan() {
    if (!leadPlan || !leadPlanLead?.id) return
    setLeadPlanSaving(true)
    setLeadPlanSaveNotice("")
    try {
      const data = await api<{
        ok: true
        plan: { id: string; title: string }
      }>(orgPath("/api/crm/plans"), {
        method: "POST",
        body: JSON.stringify({
          leadId: leadPlanLead.id,
          title: `${leadPlanLead.organisation_name || "Lead"} outreach plan`,
          sequenceName: leadPlanSequenceName,
          source: leadPlanSource,
          status: "saved",
          plan: leadPlan,
        }),
      })
      setNotice(`Saved plan: ${data.plan?.title || "Outreach plan"}`)
      setLeadPlanOpen(false)
      setLeadPlanSaveNotice("")
      if (nav === "plans") void loadSavedPlans()
    } catch (err) {
      setLeadPlanError(err instanceof Error ? err.message : "Could not save plan")
    } finally {
      setLeadPlanSaving(false)
    }
  }

  async function onDeleteSavedPlan(planId: string) {
    try {
      await api(orgPath("/api/crm/plans", { id: planId }), { method: "DELETE" })
      setNotice("Plan deleted")
      if (selectedSavedPlanId === planId) setSelectedSavedPlanId(null)
      void loadSavedPlans()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete plan")
    }
  }

  async function onApprovePlanAsSequence(planRow: (typeof savedPlans)[number]) {
    if (!planRow.plan.steps?.length) {
      setError("This plan has no steps to convert into a sequence")
      return
    }
    setPlanApproving(true)
    setError("")
    try {
      const leadName = planRow.lead.organisation_name || planRow.title || "Lead"
      const planNumber =
        savedPlans.filter((p) => p.lead.id === planRow.lead.id).findIndex((p) => p.id === planRow.id) + 1 || 1
      const sequenceName = `${leadName} · Plan #${planNumber}`
      const graph = graphFromOutreachPlan(planRow.plan, sequenceName)

      const created = await api<{ ok: true; sequence: SequenceRow; graph: SequenceGraph }>(
        orgPath("/api/crm/sequences", { action: "create" }),
        {
          method: "POST",
          body: JSON.stringify({
            mode: "blank",
            name: sequenceName,
            graph,
          }),
        },
      )

      await api(orgPath("/api/crm/plans", { id: planRow.id }), {
        method: "PATCH",
        body: JSON.stringify({
          status: "approved",
          sequenceId: created.sequence.id,
          sequenceName: created.sequence.name,
        }),
      })

      setSequencePlaybooks((rows) => {
        if (rows.some((s) => s.id === created.sequence.id)) return rows
        return [
          {
            id: created.sequence.id,
            name: created.sequence.name,
            is_default: false,
            step_count: created.graph?.nodes?.filter((n) => n.type === "email" || n.type === "whatsapp").length,
          },
          ...rows,
        ]
      })
      setSequenceLoading(true)
      setSelectedSequenceId(created.sequence.id)
      setDraftName(created.sequence.name)
      setSequenceGraph(normalizeGraph(created.graph))
      setSequenceGraphKey((k) => k + 1)
      setNotice(`Approved — created sequence “${created.sequence.name}” with wait delays`)
      await refresh()
      await loadSavedPlans()

      setPlanDefaultPrompt({
        planId: planRow.id,
        leadId: planRow.lead.id,
        leadName,
        sequenceId: created.sequence.id,
        sequenceName: created.sequence.name,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not approve plan")
    } finally {
      setPlanApproving(false)
    }
  }

  async function onConfirmLeadDefaultSequence(useAsDefault: boolean) {
    const prompt = planDefaultPrompt
    setPlanDefaultPrompt(null)
    if (!prompt || !useAsDefault) {
      if (prompt) {
        setNav("sequences")
        setNotice(`Sequence “${prompt.sequenceName}” is ready in Sequences`)
      }
      return
    }
    try {
      await api(orgPath("/api/crm/plans", { action: "prefer-sequence" }), {
        method: "POST",
        body: JSON.stringify({
          leadId: prompt.leadId,
          sequenceId: prompt.sequenceId,
        }),
      })
      setNav("sequences")
      setNotice(
        `“${prompt.sequenceName}” is assigned only to ${prompt.leadName}. Other leads still use the workspace default.`,
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not set lead default sequence")
      setNav("sequences")
    }
  }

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
          plans: savedPlans.length,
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
              plans: savedPlans.length || undefined,
            }}
            compact={nav === "sequences"}
          />
          <form onSubmit={onAskAgent} className="space-y-2">
            <label className="flex items-center gap-2 rounded-2xl bg-[var(--app-input)] px-3.5 py-2.5">
              <Search className="size-3.5 shrink-0 text-[color:var(--app-faint)]" />
              <input
                value={ask}
                onChange={(e) => setAsk(e.target.value)}
                placeholder="Ask the agent: which leads haven't replied in 10 days?"
                disabled={askBusy}
                className="w-full bg-transparent text-[13px] text-[var(--app-ink)] outline-none placeholder:text-[color:var(--app-faint)] disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={askBusy || !ask.trim()}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#f04420] px-2.5 py-1 text-[11px] font-semibold text-white disabled:opacity-50"
              >
                {askBusy ? <LoaderCircle className="size-3.5 animate-spin" /> : <Sparkles className="size-3.5" />}
                {askBusy ? "Asking…" : "Ask"}
              </button>
            </label>
            {askError ? (
              <p className="rounded-xl border border-[#e8a39a] bg-[#fde8e4] px-3 py-2 text-[12px] text-[#9b2c1f]">
                {askError}
              </p>
            ) : null}
            {askAnswer ? (
              <div className="rounded-2xl border border-[color:var(--app-border)] bg-[var(--app-panel)] px-3.5 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--app-faint)]">
                    Agent answer
                  </p>
                  {askMeta ? <p className="text-[10px] text-[color:var(--app-faint)]">{askMeta}</p> : null}
                </div>
                <p className="mt-1 text-[13px] leading-relaxed text-[var(--app-ink)]">{askAnswer}</p>
              </div>
            ) : null}
          </form>
        </div>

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
                    {agentBriefingMeta ? (
                      <span className="ml-2 text-[10px] font-normal text-[color:var(--app-faint)]">
                        {agentBriefingMeta}
                      </span>
                    ) : null}
                    <span className="ml-2 font-normal text-[color:var(--app-muted)]">
                      {loading || agentBriefingLoading ? "Loading…" : briefingText}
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
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h1 className="text-xl font-semibold tracking-tight">Leads</h1>
                <p className="text-[12px] text-[color:var(--app-muted)]">
                  Workspace leads — list, add, view, edit, or delete.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ["list", "Leads"],
                    ["add", editingLeadId ? "Edit lead" : "Add lead"],
                    ["bulk", "Bulk upload"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      if (id === "add" && !editingLeadId) resetLeadForm()
                      if (id === "list") {
                        setViewingLead(null)
                        if (editingLeadId) resetLeadForm()
                      }
                      if (id === "bulk") {
                        setViewingLead(null)
                        if (editingLeadId) resetLeadForm()
                      }
                      setLeadsTab(id)
                    }}
                    className={cn(
                      "h-8 rounded-lg px-3 text-[12px] font-medium",
                      leadsTab === id
                        ? "bg-[#f04420] text-white"
                        : "crm-chip-3d border border-[color:var(--app-border)] bg-[var(--app-soft)]",
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {leadsTab === "list" ? (
              <CrmPanel tint="dark" className="overflow-hidden p-0">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[color:var(--app-border)] px-4 py-3">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold">
                      All leads ({filteredLeads.length}
                      {leadStreamFilter !== "all" ? ` / ${leads.length}` : ""}
                      {leadsTotal > leads.length ? ` of ${leadsTotal}` : ""})
                    </h2>
                    {leadsTotal > leads.length ? (
                      <button
                        type="button"
                        disabled={leadsLoadingMore}
                        onClick={() => void loadAllLeads()}
                        className="h-7 rounded-lg border border-[color:var(--app-border)] bg-[var(--app-soft)] px-2.5 text-[11px] font-medium disabled:opacity-60"
                      >
                        {leadsLoadingMore ? "Loading…" : `Show all ${leadsTotal}`}
                      </button>
                    ) : leadsLimitMode === "all" && leadsTotal > 200 ? (
                      <button
                        type="button"
                        disabled={loading}
                        onClick={() => void refresh({ leadsLimit: "200" })}
                        className="h-7 rounded-lg border border-[color:var(--app-border)] bg-[var(--app-soft)] px-2.5 text-[11px] font-medium disabled:opacity-60"
                      >
                        Show latest 200
                      </button>
                    ) : null}
                    <div className="flex flex-wrap items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setLeadStreamFilter("all")}
                        className={cn(
                          "h-7 rounded-lg px-2.5 text-[11px] font-medium",
                          leadStreamFilter === "all"
                            ? "bg-[#f04420] text-white"
                            : "border border-[color:var(--app-border)] bg-[var(--app-soft)]",
                        )}
                      >
                        All ({leads.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setLeadStreamFilter("unassigned")}
                        className={cn(
                          "h-7 rounded-lg px-2.5 text-[11px] font-medium",
                          leadStreamFilter === "unassigned"
                            ? "bg-[#f04420] text-white"
                            : "border border-[color:var(--app-border)] bg-[var(--app-soft)]",
                        )}
                      >
                        All streams ({leadStreamFilterOptions.unassigned})
                      </button>
                      {leadStreamFilterOptions.streams.map((stream) => (
                        <button
                          key={stream.id}
                          type="button"
                          onClick={() => setLeadStreamFilter(stream.id)}
                          className={cn(
                            "h-7 max-w-[11rem] truncate rounded-lg px-2.5 text-[11px] font-medium",
                            leadStreamFilter === stream.id
                              ? "bg-[#f04420] text-white"
                              : "border border-[color:var(--app-border)] bg-[var(--app-soft)]",
                          )}
                          title={stream.name}
                        >
                          {stream.name} ({stream.count})
                        </button>
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      resetLeadForm()
                      setLeadsTab("add")
                    }}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#f04420] px-3 text-[12px] font-medium text-white"
                  >
                    <Plus className="size-3.5" /> Add lead
                  </button>
                </div>
                {leads.length === 0 ? (
                  <p className="px-4 py-10 text-center text-sm text-[color:var(--app-muted)]">
                    No leads yet. Use Add lead to capture the first one.
                  </p>
                ) : filteredLeads.length === 0 ? (
                  <p className="px-4 py-10 text-center text-sm text-[color:var(--app-muted)]">
                    No leads in this stream filter. Try All or another stream.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-left text-[12px]">
                      <thead className="border-b border-[color:var(--app-border)] bg-[var(--app-soft)] text-[10px] uppercase tracking-[0.12em] text-[color:var(--app-muted)]">
                        <tr>
                          <th className="px-3 py-2.5 font-semibold">Organisation</th>
                          <th className="px-3 py-2.5 font-semibold">Contact</th>
                          <th className="px-3 py-2.5 font-semibold">Stream</th>
                          <th className="px-3 py-2.5 font-semibold">Source</th>
                          <th className="px-3 py-2.5 font-semibold">Owner</th>
                          <th className="px-3 py-2.5 font-semibold">Stage</th>
                          <th className="px-3 py-2.5 font-semibold">Next</th>
                          <th className="px-3 py-2.5 font-semibold">Created</th>
                          <th className="px-3 py-2.5 font-semibold">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredLeads.map((lead) => {
                          const sourceLabel =
                            LEAD_SOURCES.find((s) => s.value === (lead.source_channel || lead.source))?.label ||
                            lead.source_channel ||
                            lead.source ||
                            "—"
                          const busy = leadActionBusy === lead.id
                          return (
                            <tr
                              key={lead.id}
                              className="border-b border-[color:var(--app-border)]/70 align-top hover:bg-[var(--app-hover)]"
                            >
                              <td className="px-3 py-3">
                                <p className="font-semibold text-[var(--app-ink)]">{lead.organisation_name}</p>
                                {lead.notes ? (
                                  <p className="mt-0.5 line-clamp-1 text-[11px] text-[color:var(--app-muted)]">
                                    {lead.notes}
                                  </p>
                                ) : null}
                              </td>
                              <td className="px-3 py-3">
                                <p>{lead.contact_name || "—"}</p>
                                <p className="text-[11px] text-[color:var(--app-muted)]">{lead.contact_email}</p>
                                {lead.contact_phone ? (
                                  <p className="text-[11px] text-[color:var(--app-muted)]">{lead.contact_phone}</p>
                                ) : null}
                              </td>
                              <td className="px-3 py-3">{lead.stream_name || "All streams"}</td>
                              <td className="px-3 py-3">
                                <p>{sourceLabel}</p>
                                {lead.source_detail ? (
                                  <p className="text-[11px] text-[color:var(--app-muted)]">{lead.source_detail}</p>
                                ) : null}
                              </td>
                              <td className="px-3 py-3">
                                {lead.assigned_name || lead.assigned_email || "Unassigned"}
                              </td>
                              <td className="px-3 py-3">
                                <span className="rounded-full bg-[var(--app-chip)] px-2 py-0.5 text-[10px] font-semibold uppercase text-[var(--app-chip-ink)]">
                                  {lead.stage}
                                </span>
                              </td>
                              <td className="px-3 py-3 text-[11px] text-[color:var(--app-muted)]">
                                {lead.next_job
                                  ? `${lead.next_job.prompt_key} · ${fmtWhen(lead.next_job.scheduled_at)}`
                                  : "—"}
                              </td>
                              <td className="px-3 py-3 text-[11px] text-[color:var(--app-muted)]">
                                {lead.created_at ? fmtWhen(lead.created_at) : "—"}
                              </td>
                              <td className="px-3 py-3">
                                <div className="flex flex-wrap gap-1">
                                  <button
                                    type="button"
                                    disabled={busy}
                                    title="View"
                                    onClick={() => void onViewLead(lead)}
                                    className="inline-flex h-7 items-center gap-1 rounded-lg border border-[color:var(--app-border)] px-2 text-[11px]"
                                  >
                                    <Eye className="size-3" /> View
                                  </button>
                                  <button
                                    type="button"
                                    disabled={busy}
                                    title="Edit"
                                    onClick={() => startEditLead(lead)}
                                    className="inline-flex h-7 items-center gap-1 rounded-lg border border-[color:var(--app-border)] px-2 text-[11px]"
                                  >
                                    <Pencil className="size-3" /> Edit
                                  </button>
                                  <button
                                    type="button"
                                    disabled={busy || (leadPlanBusy && leadPlanLead?.id === lead.id)}
                                    title="Ask agent for flow, timings, and content"
                                    onClick={() => void onAskLeadAgent(lead)}
                                    className="inline-flex h-7 items-center gap-1 rounded-lg border border-[color:var(--app-border)] bg-[var(--app-soft)] px-2 text-[11px]"
                                  >
                                    {leadPlanBusy && leadPlanLead?.id === lead.id ? (
                                      <LoaderCircle className="size-3 animate-spin" />
                                    ) : (
                                      <Sparkles className="size-3 text-[#f04420]" />
                                    )}
                                    Ask agent
                                  </button>
                                  <button
                                    type="button"
                                    disabled={busy}
                                    title="Delete"
                                    onClick={() => void onDeleteLead(lead)}
                                    className="inline-flex h-7 items-center gap-1 rounded-lg border border-[color:var(--app-border)] px-2 text-[11px] text-[#c0392b]"
                                  >
                                    <Trash2 className="size-3" /> Delete
                                  </button>
                                  {lead.next_job ? (
                                    <button
                                      type="button"
                                      disabled={Boolean(sendingId)}
                                      onClick={() => void onApproveSend(lead.id)}
                                      className="inline-flex h-7 items-center gap-1 rounded-lg bg-[#f04420] px-2 text-[11px] font-medium text-white"
                                    >
                                      <Mail className="size-3" /> Send
                                    </button>
                                  ) : null}
                                </div>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </CrmPanel>
            ) : null}

            {leadsTab === "bulk" ? (
              <CrmPanel tint="dark" className="space-y-4 p-4">
                <div>
                  <h2 className="text-base font-semibold">Bulk upload</h2>
                  <p className="mt-1 text-sm text-[color:var(--app-muted)]">
                    Download the template, fill rows, then choose the file to preview. Nothing is saved
                    until you confirm. Empty Stream uses Lead Service + Also Pitch (split on / , | &amp;).
                    Exact lookup first, then fuzzy match.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={onDownloadLeadTemplate}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[color:var(--app-border)] bg-[var(--app-soft)] px-3 text-[12px] font-medium"
                  >
                    Download template
                  </button>
                  <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-[#f04420] px-3 text-[12px] font-medium text-white">
                    <Upload className="size-3.5" />
                    {bulkPreview.length ? "Choose another file" : "Choose file"}
                    <input
                      type="file"
                      accept=".xlsx,.xls,.csv"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0] || null
                        e.target.value = ""
                        void onBulkFileSelected(file)
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    disabled={bulkBusy || !bulkPreview.length}
                    onClick={onRequestBulkConfirm}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[color:var(--app-border)] px-3 text-[12px] font-medium disabled:opacity-50"
                  >
                    Review &amp; import {bulkPreview.length ? `(${bulkPreview.length})` : ""}
                  </button>
                  {bulkPreview.length ? (
                    <button
                      type="button"
                      disabled={bulkBusy}
                      onClick={onClearBulkPreview}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[color:var(--app-border)] px-3 text-[12px] font-medium text-[color:var(--app-muted)] disabled:opacity-50"
                    >
                      Cancel preview
                    </button>
                  ) : null}
                </div>
                <p className="text-[11px] text-[color:var(--app-muted)]">
                  Only Company is required. Multiple streams are kept on the lead; primary stream is the
                  first match (or All).
                </p>
                {bulkPreview.length ? (
                  <div className="overflow-x-auto rounded-xl border border-[color:var(--app-border)]">
                    <table className="min-w-full text-left text-[11px]">
                      <thead className="bg-[var(--app-soft)] text-[10px] uppercase tracking-[0.1em] text-[color:var(--app-muted)]">
                        <tr>
                          <th className="px-2 py-2">Row</th>
                          <th className="px-2 py-2">Company</th>
                          <th className="px-2 py-2">Phone</th>
                          <th className="px-2 py-2">Email</th>
                          <th className="px-2 py-2">Lead service</th>
                          <th className="px-2 py-2">Also pitch</th>
                          <th className="px-2 py-2">Stream col</th>
                          <th className="px-2 py-2">Resolved streams</th>
                          <th className="px-2 py-2">Match</th>
                          <th className="px-2 py-2">Incharge</th>
                        </tr>
                      </thead>
                      <tbody>
                        {bulkPreview.slice(0, 80).map((row) => {
                          const kinds = [...new Set(row.streamMatches.map((m) => m.kind))]
                          return (
                            <tr key={row.row} className="border-t border-[color:var(--app-border)]/70 align-top">
                              <td className="px-2 py-1.5 text-[color:var(--app-muted)]">{row.row}</td>
                              <td className="px-2 py-1.5 font-medium">{row.company || "—"}</td>
                              <td className="px-2 py-1.5 whitespace-nowrap">{row.phone || "—"}</td>
                              <td className="px-2 py-1.5 break-all">{row.email || "—"}</td>
                              <td className="px-2 py-1.5">{row.leadService || "—"}</td>
                              <td className="px-2 py-1.5">{row.alsoPitch || "—"}</td>
                              <td className="px-2 py-1.5">{row.stream || "—"}</td>
                              <td className="px-2 py-1.5">
                                <p>{row.primaryStreamName || "All"}</p>
                                {row.streamSource === "lead_service_also_pitch" ? (
                                  <p className="text-[10px] text-[color:var(--app-muted)]">from service/pitch</p>
                                ) : null}
                                {row.unmatchedHints.length ? (
                                  <p className="text-[10px] text-[#c0392b]">
                                    unmatched: {row.unmatchedHints.join(", ")}
                                  </p>
                                ) : null}
                              </td>
                              <td className="px-2 py-1.5">
                                {kinds.map((k) => (
                                  <span
                                    key={k}
                                    className={cn(
                                      "mr-1 inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase",
                                      k === "exact"
                                        ? "bg-[#d8f0e4] text-[#1c5c40]"
                                        : k === "fuzzy"
                                          ? "bg-[#f5e6c8] text-[#6b4f12]"
                                          : k === "all"
                                            ? "bg-[var(--app-chip)] text-[var(--app-chip-ink)]"
                                            : "bg-[#f5d4d0] text-[#8a2f24]",
                                    )}
                                  >
                                    {k}
                                  </span>
                                ))}
                              </td>
                              <td className="px-2 py-1.5">{row.incharge || "—"}</td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                    {bulkPreview.length > 80 ? (
                      <p className="border-t border-[color:var(--app-border)] px-3 py-2 text-[11px] text-[color:var(--app-muted)]">
                        Showing first 80 of {bulkPreview.length} rows
                      </p>
                    ) : null}
                  </div>
                ) : null}
                {bulkResult ? (
                  <div className="rounded-xl border border-[color:var(--app-border)] bg-[var(--app-soft)] px-3 py-2 text-[12px]">
                    <p>
                      Created {bulkResult.created}
                      {bulkResult.failed ? <> · Failed {bulkResult.failed}</> : null}
                    </p>
                    {bulkResult.errors.length ? (
                      <ul className="mt-2 max-h-40 space-y-1 overflow-y-auto text-[11px] text-[#c0392b]">
                        {bulkResult.errors.map((err) => (
                          <li key={`${err.row}-${err.error}`}>
                            Row {err.row}
                            {err.company ? ` (${err.company})` : ""}: {err.error}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                ) : null}

                {bulkConfirmOpen ? (
                  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm">
                    <div className="w-full max-w-lg rounded-2xl border border-[color:var(--app-border)] bg-[var(--app-panel)] p-5 shadow-xl">
                      <h3 className="text-lg font-semibold">Confirm bulk import</h3>
                      <p className="mt-2 text-sm text-[color:var(--app-muted)]">
                        You are about to insert {bulkPreview.length} lead(s) into this workspace. Review the
                        preview table first — this cannot be undone in bulk.
                      </p>
                      <ul className="mt-3 space-y-1 text-[12px] text-[color:var(--app-muted)]">
                        <li>
                          Stream from Lead Service/Also Pitch:{" "}
                          {bulkPreview.filter((r) => r.streamSource === "lead_service_also_pitch").length}
                        </li>
                        <li>
                          Fuzzy stream matches:{" "}
                          {bulkPreview.filter((r) => r.streamMatches.some((m) => m.kind === "fuzzy")).length}
                        </li>
                        <li>
                          Rows with unmatched stream hints:{" "}
                          {bulkPreview.filter((r) => r.unmatchedHints.length).length}
                        </li>
                      </ul>
                      {bulkBusy && bulkProgress ? (
                        <div className="mt-4 space-y-2">
                          <p className="text-sm font-medium">
                            Importing {bulkProgress.done} / {bulkProgress.total}…
                          </p>
                          <div className="h-2 overflow-hidden rounded-full bg-[var(--app-soft)]">
                            <div
                              className="h-full rounded-full bg-[#f04420] transition-all"
                              style={{
                                width: `${Math.max(4, Math.round((bulkProgress.done / Math.max(bulkProgress.total, 1)) * 100))}%`,
                              }}
                            />
                          </div>
                          <p className="text-[11px] text-[color:var(--app-muted)]">
                            Keep this tab open until it finishes.
                          </p>
                        </div>
                      ) : null}
                      <div className="mt-5 flex flex-wrap justify-end gap-2">
                        <button
                          type="button"
                          disabled={bulkBusy}
                          onClick={() => setBulkConfirmOpen(false)}
                          className="h-10 rounded-xl border border-[color:var(--app-border)] px-4 text-sm disabled:opacity-50"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={bulkBusy}
                          onClick={() => void onConfirmBulkUpload()}
                          className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#f04420] px-4 text-sm font-medium text-white disabled:opacity-60"
                        >
                          {bulkBusy ? <LoaderCircle className="size-4 animate-spin" /> : null}
                          {bulkBusy ? "Importing…" : "Confirm & insert"}
                        </button>
                      </div>
                    </div>
                  </div>
                ) : null}
              </CrmPanel>
            ) : null}

            {leadsTab === "add" ? (
              <CrmPanel tint="dark" className="mx-auto max-w-2xl p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold">
                      {editingLeadId ? "Edit lead" : "Add lead"}
                    </h2>
                    <p className="mt-1 text-sm text-[color:var(--app-muted)]">
                      Organisation name is required; contact, email, and phone are optional.
                    </p>
                  </div>
                  {editingLeadId ? (
                    <button
                      type="button"
                      onClick={() => {
                        resetLeadForm()
                        setLeadsTab("list")
                      }}
                      className="h-8 rounded-lg border border-[color:var(--app-border)] px-3 text-[12px]"
                    >
                      Cancel edit
                    </button>
                  ) : null}
                </div>
                <form onSubmit={onCreateLead} className="mt-4 space-y-3">
                  {(
                    [
                      ["organisationName", "Organisation", "e.g. Resolve"],
                      ["contactName", "Contact name", "Optional"],
                      ["email", "Email", "Optional"],
                      ["phone", "Phone", "Optional"],
                    ] as const
                  ).map(([key, label, placeholder]) => (
                    <label key={key} className="block text-[12px] text-[color:var(--app-muted)]">
                      {label}
                      <input
                        required={key === "organisationName"}
                        value={form[key]}
                        onChange={(e) => setForm((c) => ({ ...c, [key]: e.target.value }))}
                        placeholder={placeholder}
                        className={fieldClass}
                      />
                    </label>
                  ))}
                  {!editingLeadId ? (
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
                  ) : null}
                  <label className="block text-[12px] text-[color:var(--app-muted)]">
                    Stream (service / feature)
                    <select
                      value={form.streamId}
                      onChange={(e) => setForm((c) => ({ ...c, streamId: e.target.value }))}
                      className={fieldClass}
                    >
                      <option value="all">All streams</option>
                      {streams
                        .filter((s) => s.is_active)
                        .map((stream) => (
                          <option key={stream.id} value={stream.id}>
                            {stream.name}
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
                  {!editingLeadId ? (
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
                  ) : null}
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#f04420] text-sm font-medium text-white disabled:opacity-60"
                  >
                    {saving ? <LoaderCircle className="size-4 animate-spin" /> : editingLeadId ? <Pencil className="size-4" /> : <Plus className="size-4" />}
                    {saving ? "Saving…" : editingLeadId ? "Update lead" : "Save lead"}
                  </button>
                </form>
              </CrmPanel>
            ) : null}

            {viewingLead ? (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm">
                <div className="w-full max-w-lg rounded-2xl border border-[color:var(--app-border)] bg-[var(--app-panel)] p-5 shadow-xl">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[color:var(--app-muted)]">
                        Lead details
                      </p>
                      <h3 className="mt-1 text-lg font-semibold">{viewingLead.organisation_name}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setViewingLead(null)}
                      className="h-8 rounded-lg border border-[color:var(--app-border)] px-3 text-[12px]"
                    >
                      Close
                    </button>
                  </div>
                  <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="text-[11px] text-[color:var(--app-muted)]">Contact</dt>
                      <dd>{viewingLead.contact_name || "—"}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-[color:var(--app-muted)]">Email</dt>
                      <dd className="break-all">{viewingLead.contact_email || "—"}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-[color:var(--app-muted)]">Phone</dt>
                      <dd>{viewingLead.contact_phone || "—"}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-[color:var(--app-muted)]">Stream</dt>
                      <dd>{viewingLead.stream_name || "All streams"}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-[color:var(--app-muted)]">Source</dt>
                      <dd>
                        {LEAD_SOURCES.find((s) => s.value === (viewingLead.source_channel || viewingLead.source))
                          ?.label ||
                          viewingLead.source_channel ||
                          viewingLead.source ||
                          "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-[color:var(--app-muted)]">Owner</dt>
                      <dd>{viewingLead.assigned_name || viewingLead.assigned_email || "Unassigned"}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-[color:var(--app-muted)]">Stage</dt>
                      <dd>{viewingLead.stage}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-[color:var(--app-muted)]">Status</dt>
                      <dd>{viewingLead.status || "active"}</dd>
                    </div>
                  </dl>
                  {viewingLead.source_detail ? (
                    <p className="mt-3 text-sm text-[color:var(--app-muted)]">
                      Detail: {viewingLead.source_detail}
                    </p>
                  ) : null}
                  {viewingLead.notes ? (
                    <p className="mt-2 rounded-xl bg-[var(--app-soft)] p-3 text-sm">{viewingLead.notes}</p>
                  ) : null}
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => startEditLead(viewingLead)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#f04420] px-3 text-[12px] font-medium text-white"
                    >
                      <Pencil className="size-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeleteLead(viewingLead)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[color:var(--app-border)] px-3 text-[12px] text-[#c0392b]"
                    >
                      <Trash2 className="size-3.5" /> Delete
                    </button>
                  </div>
                </div>
              </div>
            ) : null}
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
                    What the agent does — same cadence for every lead; open an email step and set stream-specific
                    subject/body when the pitch should change (Website vs Marketing, etc.).
                  </p>
                </div>
                <div className="min-w-0 space-y-3">
                  {sequenceLoading || !selectedSequenceId ? (
                    <CrmPanel tint="dark" className="min-h-[22rem] p-0">
                      <AppLoader label="Loading sequence builder…" />
                    </CrmPanel>
                  ) : (
                    <SequenceBuilder
                      key={`${selectedSequenceId}-${sequenceGraphKey}`}
                      graph={sequenceGraph}
                      onChange={setSequenceGraph}
                      onSave={() => void onSaveSequenceGraph()}
                      onTestRun={() => void onTestSequenceRun()}
                      saving={sequenceSaving}
                      testing={sequenceTesting}
                      playbooks={
                        sequencePlaybooks.length
                          ? sequencePlaybooks
                          : overview?.sequences || []
                      }
                      selectedPlaybookId={selectedSequenceId}
                      onSelectPlaybook={onSelectSequencePlaybook}
                      onNewPlaybook={() => setNewSequenceOpen(true)}
                      draftName={draftName}
                      onDraftNameChange={setDraftName}
                      onDuplicatePlaybook={() => void onDuplicateSequence()}
                      onDeletePlaybook={() => void onDeleteSequence()}
                      onSetDefaultPlaybook={() => void onSetDefault(selectedSequenceId)}
                      streams={streams.filter((s) => s.is_active).map((s) => ({ id: s.id, name: s.name, is_active: s.is_active }))}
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

        {nav === "streams" ? (
          <div className="space-y-3">
            <div>
              <h1 className="text-xl font-semibold tracking-tight">Streams</h1>
              <p className="text-[12px] text-[color:var(--app-muted)]">
                Features, services, or product lines for this workspace — pick one (or all) when you add a lead.
              </p>
            </div>
            <div className="grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
              <CrmPanel tint="dark" className="p-4">
                <h2 className="text-base font-semibold">
                  {editingStreamId ? "Edit stream" : "Add stream"}
                </h2>
                <form onSubmit={onSaveStream} className="mt-4 space-y-3">
                  <label className="block text-[12px] text-[color:var(--app-muted)]">
                    Name
                    <input
                      required
                      value={streamName}
                      onChange={(e) => setStreamName(e.target.value)}
                      placeholder="e.g. Website, Digital Marketing, AI Sales Agent"
                      className={fieldClass}
                    />
                  </label>
                  <label className="block text-[12px] text-[color:var(--app-muted)]">
                    Description
                    <textarea
                      value={streamDescription}
                      onChange={(e) => setStreamDescription(e.target.value)}
                      placeholder="Optional — what this stream covers"
                      rows={3}
                      className={cn(fieldClass, "min-h-[5rem] resize-y")}
                    />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="submit"
                      disabled={streamBusy || !streamName.trim()}
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#f04420] px-4 text-sm font-medium text-white disabled:opacity-60"
                    >
                      {streamBusy ? <LoaderCircle className="size-4 animate-spin" /> : <Plus className="size-4" />}
                      {editingStreamId ? "Save changes" : "Add stream"}
                    </button>
                    {editingStreamId ? (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingStreamId(null)
                          setStreamName("")
                          setStreamDescription("")
                        }}
                        className="h-10 rounded-xl border border-[color:var(--app-border)] px-4 text-sm text-[color:var(--app-muted)]"
                      >
                        Cancel
                      </button>
                    ) : null}
                  </div>
                </form>
              </CrmPanel>
              <CrmPanel tint="dark" className="p-4" delay={0.08}>
                <h2 className="text-base font-semibold">
                  Workspace streams ({streams.length})
                </h2>
                {streamsLoading ? (
                  <p className="mt-3 text-sm text-[color:var(--app-muted)]">Loading…</p>
                ) : streams.length === 0 ? (
                  <p className="mt-3 text-sm text-[color:var(--app-muted)]">
                    No streams yet. Add Website, Marketing, Software — whatever this company sells.
                  </p>
                ) : (
                  <ul className="mt-3 space-y-2">
                    {streams.map((stream) => (
                      <li
                        key={stream.id}
                        className="crm-chip-3d rounded-2xl border border-[color:var(--app-border)] bg-[var(--app-soft)] px-3 py-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold">{stream.name}</p>
                            {stream.description ? (
                              <p className="mt-0.5 text-[12px] text-[color:var(--app-muted)]">{stream.description}</p>
                            ) : null}
                          </div>
                          <span
                            className={cn(
                              "rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase",
                              stream.is_active
                                ? "bg-[#d8f0e4] text-[#1c5c40]"
                                : "bg-[var(--app-chip)] text-[var(--app-chip-ink)]",
                            )}
                          >
                            {stream.is_active ? "Active" : "Off"}
                          </span>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={streamBusy}
                            onClick={() => startEditStream(stream)}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[color:var(--app-border)] px-2.5 text-[12px]"
                          >
                            <Pencil className="size-3.5" /> Edit
                          </button>
                          <button
                            type="button"
                            disabled={streamBusy}
                            onClick={() => void onToggleStream(stream)}
                            className="h-8 rounded-lg border border-[color:var(--app-border)] px-2.5 text-[12px]"
                          >
                            {stream.is_active ? "Turn off" : "Turn on"}
                          </button>
                          <button
                            type="button"
                            disabled={streamBusy}
                            onClick={() => void onDeleteStream(stream)}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[color:var(--app-border)] px-2.5 text-[12px] text-[#c0392b]"
                          >
                            <Trash2 className="size-3.5" /> Remove
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </CrmPanel>
            </div>
          </div>
        ) : null}

        {nav === "notepad" ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h1 className="text-xl font-semibold tracking-tight">Notepad</h1>
                <p className="text-[12px] text-[color:var(--app-muted)]">
                  Workspace scratch book — dump thoughts, then pin sticky notes when you want them on the board.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={notepadBusy}
                  onClick={() => void onToggleStickyMode()}
                  className={cn(
                    "inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[12px] font-medium",
                    stickyEnabled
                      ? "bg-[#f04420] text-white"
                      : "border border-[color:var(--app-border)] bg-[var(--app-soft)]",
                  )}
                >
                  <StickyNote className="size-3.5" />
                  Sticky notes {stickyEnabled ? "on" : "off"}
                </button>
                <button
                  type="button"
                  onClick={() => void refreshNotepad()}
                  className="h-8 rounded-lg border border-[color:var(--app-border)] bg-[var(--app-soft)] px-3 text-[12px] font-medium"
                >
                  Refresh
                </button>
              </div>
            </div>

            <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
              <CrmPanel tint="dark" className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-semibold">Scratch pad</h2>
                  <span className="text-[11px] text-[color:var(--app-muted)]">
                    {scratchSaving ? "Saving…" : "Autosaves"}
                  </span>
                </div>
                <p className="mt-1 text-[12px] text-[color:var(--app-muted)]">
                  Freeform notes for this workspace — call logs, ideas, reminders.
                </p>
                {notepadLoading ? (
                  <p className="mt-4 text-sm text-[color:var(--app-muted)]">Loading…</p>
                ) : (
                  <textarea
                    value={scratchBody}
                    onChange={(e) => queueScratchSave(e.target.value)}
                    placeholder="Write anything…"
                    rows={16}
                    className={cn(fieldClass, "mt-3 min-h-[18rem] resize-y font-[inherit] leading-relaxed")}
                  />
                )}
              </CrmPanel>

              <div className="space-y-3">
                <CrmPanel tint="dark" className="p-4">
                  <h2 className="text-base font-semibold">
                    {editingNoteId ? "Edit sticky" : "New sticky"}
                  </h2>
                  {!stickyEnabled ? (
                    <p className="mt-2 text-[12px] text-[color:var(--app-muted)]">
                      Sticky notes are off. Turn them on above to add cards to the board.
                    </p>
                  ) : (
                    <form onSubmit={onSaveStickyNote} className="mt-3 space-y-3">
                      <label className="block text-[12px] text-[color:var(--app-muted)]">
                        Title
                        <input
                          value={noteDraft.title}
                          onChange={(e) => setNoteDraft((c) => ({ ...c, title: e.target.value }))}
                          placeholder="e.g. Call back Ankit"
                          className={fieldClass}
                        />
                      </label>
                      <label className="block text-[12px] text-[color:var(--app-muted)]">
                        Note
                        <textarea
                          value={noteDraft.body}
                          onChange={(e) => setNoteDraft((c) => ({ ...c, body: e.target.value }))}
                          placeholder="Details…"
                          rows={4}
                          className={cn(fieldClass, "min-h-[5.5rem] resize-y")}
                        />
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {STICKY_COLORS.map((c) => (
                          <button
                            key={c.value}
                            type="button"
                            title={c.value}
                            onClick={() => setNoteDraft((d) => ({ ...d, color: c.value }))}
                            className={cn(
                              "size-7 rounded-full border-2",
                              noteDraft.color === c.value
                                ? "border-[var(--app-ink)]"
                                : "border-transparent",
                            )}
                            style={{ background: c.bg }}
                          />
                        ))}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="submit"
                          disabled={notepadBusy}
                          className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#f04420] px-4 text-sm font-medium text-white disabled:opacity-60"
                        >
                          {notepadBusy ? (
                            <LoaderCircle className="size-4 animate-spin" />
                          ) : (
                            <Plus className="size-4" />
                          )}
                          {editingNoteId ? "Save sticky" : "Add sticky"}
                        </button>
                        {editingNoteId ? (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingNoteId(null)
                              setNoteDraft({ title: "", body: "", color: "yellow" })
                            }}
                            className="h-10 rounded-xl border border-[color:var(--app-border)] px-4 text-sm"
                          >
                            Cancel
                          </button>
                        ) : null}
                      </div>
                    </form>
                  )}
                </CrmPanel>

                {stickyEnabled ? (
                  <CrmPanel tint="dark" className="p-4">
                    <h2 className="text-base font-semibold">
                      Stickies ({stickyNotes.filter((n) => n.is_active).length})
                    </h2>
                    {stickyNotes.length === 0 ? (
                      <p className="mt-3 text-sm text-[color:var(--app-muted)]">
                        No sticky notes yet. Add one to pin it on the board.
                      </p>
                    ) : (
                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        {stickyNotes.map((note, index) => {
                          const tone =
                            STICKY_COLORS.find((c) => c.value === note.color) || STICKY_COLORS[0]
                          return (
                            <article
                              key={note.id}
                              className={cn(
                                "rounded-md p-3 shadow-sm",
                                !note.is_active && "opacity-45",
                              )}
                              style={{
                                background: tone.bg,
                                color: tone.ink,
                                transform: `rotate(${index % 2 === 0 ? -1.2 : 1.1}deg)`,
                              }}
                            >
                              <p className="text-sm font-semibold leading-snug">
                                {note.title || "Untitled"}
                              </p>
                              {note.body ? (
                                <p className="mt-1 whitespace-pre-wrap text-[12px] leading-relaxed opacity-90">
                                  {note.body}
                                </p>
                              ) : null}
                              <div className="mt-3 flex flex-wrap gap-1">
                                <button
                                  type="button"
                                  disabled={notepadBusy}
                                  onClick={() => startEditSticky(note)}
                                  className="h-7 rounded-md bg-black/10 px-2 text-[11px] font-medium"
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  disabled={notepadBusy}
                                  onClick={() => void onToggleNoteActive(note)}
                                  className="h-7 rounded-md bg-black/10 px-2 text-[11px] font-medium"
                                >
                                  {note.is_active ? "Disable" : "Enable"}
                                </button>
                                <button
                                  type="button"
                                  disabled={notepadBusy}
                                  onClick={() => void onDeleteSticky(note)}
                                  className="h-7 rounded-md bg-black/10 px-2 text-[11px] font-medium"
                                >
                                  Delete
                                </button>
                              </div>
                            </article>
                          )
                        })}
                      </div>
                    )}
                  </CrmPanel>
                ) : null}
              </div>
            </div>
          </div>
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

        {nav === "plugins" ? (
          <PluginsMarketplace
            key={pluginsSearch || "plugins"}
            integrations={integrations}
            loading={integrationsLoading}
            busyProvider={integrationBusy}
            initialQuery={pluginsSearch}
            onConnect={(provider) => void openConnectModal(provider)}
            onDisconnect={(provider, name) => void onDisconnectIntegration(provider, name)}
          />
        ) : null}

        {nav === "settings" ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h1 className="text-xl font-semibold tracking-tight">Settings</h1>
                <p className="text-[12px] text-[color:var(--app-muted)]">
                  App preferences for this workspace. Connectors live under Plugins.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ["app", "App settings"],
                    ["integrations", "Integrations"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      if (id === "integrations") {
                        setPluginsSearch("")
                        setNav("plugins")
                        return
                      }
                      setSettingsSection(id)
                      setSettingsTab("general")
                    }}
                    className={cn(
                      "h-8 rounded-lg px-3 text-[12px] font-medium",
                      settingsSection === id
                        ? "bg-[#f04420] text-white"
                        : "crm-chip-3d border border-[color:var(--app-border)] bg-[var(--app-soft)]",
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(settingsSection === "app"
                ? ([
                    ["general", "General"],
                    ["audit", "Audit log"],
                  ] as const)
                : ([
                    ["integrations", "Connections"],
                    ["whatsapp", "WhatsApp"],
                    ["forms", "Forms"],
                    ["social", "Social"],
                    ["google", "Google"],
                  ] as const)
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSettingsTab(id)}
                  className={cn(
                    "h-7 rounded-lg px-2.5 text-[11px] font-medium",
                    settingsTab === id
                      ? "bg-[var(--app-active-bg)] text-[var(--app-active-fg)]"
                      : "border border-[color:var(--app-border)] bg-[var(--app-soft)] text-[color:var(--app-muted)]",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>

            {settingsTab === "general" ? (
              <div className="grid gap-3 xl:grid-cols-2">
                <CrmPanel tint="dark" className="p-4 xl:col-span-2">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-base font-semibold">Workspace info</h2>
                      <p className="mt-1 text-[12px] text-[color:var(--app-muted)]">
                        Name, logo, contact details, and about — saved on this workspace.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setNav("streams")}
                        className="h-8 rounded-lg border border-[color:var(--app-border)] px-3 text-[12px]"
                      >
                        Manage streams
                      </button>
                      <button
                        type="button"
                        onClick={() => setNav("users")}
                        className="h-8 rounded-lg border border-[color:var(--app-border)] px-3 text-[12px]"
                      >
                        Manage users
                      </button>
                    </div>
                  </div>

                  {workspaceProfileLoading ? (
                    <div className="mt-6 flex items-center gap-2 text-[12px] text-[color:var(--app-muted)]">
                      <LoaderCircle className="h-4 w-4 animate-spin" />
                      Loading workspace info…
                    </div>
                  ) : (
                    <form onSubmit={onSaveWorkspaceProfile} className="mt-5 grid gap-4 lg:grid-cols-[11rem_minmax(0,1fr)]">
                      <div className="space-y-3">
                        <div className="grid aspect-square place-items-center overflow-hidden rounded-2xl border border-[color:var(--app-border)] bg-[var(--app-soft)]">
                          {workspaceBranding.logoUrl ? (
                            <img
                              src={workspaceBranding.logoUrl}
                              alt={`${workspaceNameDraft || "Workspace"} logo`}
                              className="h-full w-full object-contain p-3"
                            />
                          ) : (
                            <span className="px-3 text-center text-[11px] text-[color:var(--app-faint)]">
                              No logo yet
                            </span>
                          )}
                        </div>
                        <label className="inline-flex h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[color:var(--app-border)] bg-[var(--app-soft)] text-[12px] font-medium hover:bg-[var(--app-hover)]">
                          <Upload className="h-3.5 w-3.5" />
                          Upload logo
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/svg+xml"
                            className="sr-only"
                            onChange={(e) => onWorkspaceLogoFile(e.target.files?.[0] || null)}
                          />
                        </label>
                        {workspaceBranding.logoUrl ? (
                          <button
                            type="button"
                            onClick={() => setWorkspaceBranding((c) => ({ ...c, logoUrl: "" }))}
                            className="h-8 w-full rounded-lg text-[11px] text-[color:var(--app-muted)] underline-offset-2 hover:underline"
                          >
                            Remove logo
                          </button>
                        ) : null}
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="block text-[12px] text-[color:var(--app-muted)] sm:col-span-2">
                          Workspace name
                          <input
                            value={workspaceNameDraft}
                            onChange={(e) => setWorkspaceNameDraft(e.target.value)}
                            required
                            className={fieldClass}
                          />
                        </label>
                        <label className="block text-[12px] text-[color:var(--app-muted)] sm:col-span-2">
                          Tagline
                          <input
                            value={workspaceBranding.tagline}
                            onChange={(e) => setWorkspaceBranding((c) => ({ ...c, tagline: e.target.value }))}
                            placeholder="Short line under the brand"
                            className={fieldClass}
                          />
                        </label>
                        <label className="block text-[12px] text-[color:var(--app-muted)]">
                          Website
                          <input
                            value={workspaceBranding.website}
                            onChange={(e) => setWorkspaceBranding((c) => ({ ...c, website: e.target.value }))}
                            placeholder="https://"
                            className={fieldClass}
                          />
                        </label>
                        <label className="block text-[12px] text-[color:var(--app-muted)]">
                          Timezone
                          <input
                            value={workspaceTimezone}
                            onChange={(e) => setWorkspaceTimezone(e.target.value)}
                            placeholder="Asia/Kolkata"
                            className={fieldClass}
                          />
                        </label>
                        <label className="block text-[12px] text-[color:var(--app-muted)]">
                          Email
                          <input
                            type="email"
                            value={workspaceBranding.email}
                            onChange={(e) => setWorkspaceBranding((c) => ({ ...c, email: e.target.value }))}
                            className={fieldClass}
                          />
                        </label>
                        <label className="block text-[12px] text-[color:var(--app-muted)]">
                          Phone
                          <input
                            value={workspaceBranding.phone}
                            onChange={(e) => setWorkspaceBranding((c) => ({ ...c, phone: e.target.value }))}
                            className={fieldClass}
                          />
                        </label>
                        <label className="block text-[12px] text-[color:var(--app-muted)] sm:col-span-2">
                          Address
                          <input
                            value={workspaceBranding.address}
                            onChange={(e) => setWorkspaceBranding((c) => ({ ...c, address: e.target.value }))}
                            className={fieldClass}
                          />
                        </label>
                        <label className="block text-[12px] text-[color:var(--app-muted)]">
                          City
                          <input
                            value={workspaceBranding.city}
                            onChange={(e) => setWorkspaceBranding((c) => ({ ...c, city: e.target.value }))}
                            className={fieldClass}
                          />
                        </label>
                        <label className="block text-[12px] text-[color:var(--app-muted)]">
                          State
                          <input
                            value={workspaceBranding.state}
                            onChange={(e) => setWorkspaceBranding((c) => ({ ...c, state: e.target.value }))}
                            className={fieldClass}
                          />
                        </label>
                        <label className="block text-[12px] text-[color:var(--app-muted)] sm:col-span-2">
                          Country
                          <input
                            value={workspaceBranding.country}
                            onChange={(e) => setWorkspaceBranding((c) => ({ ...c, country: e.target.value }))}
                            className={fieldClass}
                          />
                        </label>
                        <label className="block text-[12px] text-[color:var(--app-muted)] sm:col-span-2">
                          About
                          <textarea
                            value={workspaceBranding.about}
                            onChange={(e) => setWorkspaceBranding((c) => ({ ...c, about: e.target.value }))}
                            rows={3}
                            placeholder="What this workspace sells or supports"
                            className={cn(fieldClass, "resize-y")}
                          />
                        </label>

                        {workspaceProfileNotice ? (
                          <div className="rounded-xl border border-[#2f9e6b]/40 bg-[#d8f0e4] px-3 py-2 text-[12px] font-medium text-[#1c1f2a] sm:col-span-2">
                            {workspaceProfileNotice}
                          </div>
                        ) : null}
                        {workspaceProfileError ? (
                          <div className="rounded-xl border border-[#e8a39a] bg-[#fde8e4] px-3 py-2 text-[12px] text-[#9b2c1f] sm:col-span-2">
                            {workspaceProfileError}
                          </div>
                        ) : null}

                        <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
                          <button
                            type="submit"
                            disabled={workspaceProfileBusy || !workspaceNameDraft.trim()}
                            className="inline-flex h-10 items-center justify-center rounded-xl bg-[#f04420] px-4 text-[13px] font-semibold text-white disabled:opacity-60"
                          >
                            {workspaceProfileBusy ? "Saving…" : "Save workspace info"}
                          </button>
                          <p className="text-[11px] text-[color:var(--app-faint)]">
                            Slug stays <span className="font-medium text-[color:var(--app-muted)]">{getActiveWorkspace().slug}</span>
                            {" · "}
                            {metrics?.total_leads ?? leads.length} leads ·{" "}
                            {streams.filter((s) => s.is_active).length} active streams
                          </p>
                        </div>
                      </div>
                    </form>
                  )}
                </CrmPanel>
                <CrmPanel tint="dark" className="p-4" delay={0.06}>
                  <h2 className="text-base font-semibold">Agent</h2>
                  <p className="mt-1 text-[12px] text-[color:var(--app-muted)]">
                    Send activity and desk tools for this workspace.
                  </p>
                  <dl className="mt-4 space-y-3 text-sm">
                    <div>
                      <dt className="text-[11px] text-[color:var(--app-muted)]">Default sequence</dt>
                      <dd className="font-medium">
                        {overview?.sequence?.name || overview?.sequences?.find((s) => s.is_default)?.name || "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-[color:var(--app-muted)]">Messages logged today</dt>
                      <dd className="font-medium tabular-nums">{metrics?.emails_logged ?? 0}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-[color:var(--app-muted)]">Active follow-ups</dt>
                      <dd className="font-medium tabular-nums">{metrics?.active_followups ?? 0}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-[color:var(--app-muted)]">Notepad stickies</dt>
                      <dd className="font-medium">
                        {stickyEnabled ? "Enabled" : "Disabled"} · {stickyNotes.filter((n) => n.is_active).length}{" "}
                        active
                      </dd>
                    </div>
                  </dl>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setNav("notepad")}
                      className="h-8 rounded-lg border border-[color:var(--app-border)] px-3 text-[12px]"
                    >
                      Open notepad
                    </button>
                    <button
                      type="button"
                      onClick={() => setNav("approvals")}
                      className="h-8 rounded-lg border border-[color:var(--app-border)] px-3 text-[12px]"
                    >
                      Approvals
                    </button>
                  </div>
                </CrmPanel>
              </div>
            ) : null}

            {settingsTab === "integrations" ? (
              <CrmPanel className="space-y-3 p-5">
                <h2 className="text-sm font-semibold">Plugins marketplace</h2>
                <p className="text-[12px] text-[color:var(--app-muted)]">
                  Connectors and skills (Gmail, WhatsApp, Calendar, and more) now live under Plugins —
                  the Claude-style marketplace for the sales agent.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setPluginsSearch("")
                    setNav("plugins")
                  }}
                  className="inline-flex h-9 items-center rounded-xl bg-[#f04420] px-3.5 text-[12px] font-semibold text-white"
                >
                  Open Plugins
                </button>
              </CrmPanel>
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

        {nav === "plans" ? (
          <div className="grid min-h-[min(36rem,calc(100vh-14rem))] gap-3 lg:grid-cols-[17.5rem_minmax(0,1fr)]">
            {/* Left: plan list */}
            <aside className="flex flex-col overflow-hidden rounded-2xl border border-[color:var(--app-border)] bg-[var(--app-card)]">
              <div className="space-y-2.5 p-3.5">
                <h1 className="text-lg font-semibold tracking-tight text-[var(--app-ink)]">Plans</h1>
                <button
                  type="button"
                  onClick={() => {
                    setCreatePlanOpen(true)
                    setCreatePlanQuery("")
                  }}
                  className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-[#f04420] px-3 text-[12px] font-semibold text-white"
                >
                  <Plus className="size-3.5" />
                  Create a plan
                </button>
                <label className="flex items-center gap-2 rounded-xl border border-[color:var(--app-border)] bg-[var(--app-input)] px-2.5 py-1.5">
                  <Search className="size-3.5 shrink-0 text-[color:var(--app-faint)]" />
                  <input
                    value={plansListQuery}
                    onChange={(e) => setPlansListQuery(e.target.value)}
                    placeholder="Search by lead"
                    className="w-full bg-transparent text-[12px] text-[var(--app-ink)] outline-none placeholder:text-[color:var(--app-faint)]"
                  />
                </label>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
                {savedPlansLoading ? (
                  <div className="flex items-center gap-2 px-2 py-6 text-[12px] text-[color:var(--app-muted)]">
                    <LoaderCircle className="size-3.5 animate-spin text-[#f04420]" />
                    Loading plans…
                  </div>
                ) : savedPlans.length === 0 ? (
                  <p className="px-2 py-8 text-center text-[12px] text-[color:var(--app-muted)]">
                    No saved plans yet.
                  </p>
                ) : (
                  <ul className="space-y-1">
                    {savedPlans
                      .filter((row) => {
                        const q = plansListQuery.trim().toLowerCase()
                        if (!q) return true
                        return [
                          row.lead.organisation_name,
                          row.lead.contact_name,
                          row.title,
                          row.sequenceName,
                        ]
                          .filter(Boolean)
                          .some((v) => String(v).toLowerCase().includes(q))
                      })
                      .map((row) => {
                        const on = selectedSavedPlanId === row.id
                        const lastDay = Math.max(0, ...row.plan.steps.map((s) => Number(s.day) || 0))
                        const emailCount = row.plan.steps.filter((s) =>
                          String(s.channel || "").toLowerCase().includes("email"),
                        ).length
                        const statusLabel =
                          row.status === "approved"
                            ? "Approved"
                            : row.status === "saved" || !row.status
                              ? "Not started"
                              : row.status.replace(/_/g, " ")
                        return (
                          <li key={row.id}>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedSavedPlanId(row.id)
                                setSelectedPlanStepIndex(0)
                                setPlanStepPreviewOpen(true)
                              }}
                              className={cn(
                                "w-full rounded-xl px-3 py-2.5 text-left transition-colors",
                                on
                                  ? "bg-[#f04420]/12 ring-1 ring-[#f04420]/25"
                                  : "hover:bg-[var(--app-hover)]",
                              )}
                            >
                              <p className="truncate text-[13px] font-semibold text-[var(--app-ink)]">
                                {row.lead.organisation_name || row.title}
                              </p>
                              <p className="mt-0.5 text-[11px] text-[color:var(--app-muted)]">
                                {emailCount || row.plan.steps.length}{" "}
                                {(emailCount || row.plan.steps.length) === 1 ? "email" : "emails"} over{" "}
                                {lastDay || row.plan.steps.length} days
                              </p>
                              <p
                                className={cn(
                                  "mt-0.5 text-[11px] font-medium capitalize",
                                  row.status === "approved" ? "text-emerald-600" : "text-[#f04420]",
                                )}
                              >
                                {statusLabel}
                              </p>
                            </button>
                          </li>
                        )
                      })}
                  </ul>
                )}
              </div>
            </aside>

            {/* Right: plan detail */}
            {(() => {
              const selected = savedPlans.find((p) => p.id === selectedSavedPlanId)
              if (!selected) {
                return (
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[color:var(--app-border)] bg-[var(--app-card)]/60 px-6 py-16 text-center">
                    <MapIcon className="size-9 text-[color:var(--app-faint)]" />
                    <p className="mt-3 text-[14px] font-medium text-[var(--app-ink)]">Select a plan</p>
                    <p className="mt-1 max-w-sm text-[12px] text-[color:var(--app-muted)]">
                      Pick a lead on the left, or create a new outreach plan.
                    </p>
                    <button
                      type="button"
                      onClick={() => setCreatePlanOpen(true)}
                      className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#f04420] px-3.5 text-[12px] font-semibold text-white"
                    >
                      <Plus className="size-3.5" />
                      Create a plan
                    </button>
                  </div>
                )
              }

              const steps = selected.plan.steps
              const stepIndex = Math.min(selectedPlanStepIndex, Math.max(0, steps.length - 1))
              const activeStep = steps[stepIndex]
              const streamLabel = selected.lead.stream_name || "All streams"
              const blurb =
                selected.plan.scheduleNote ||
                selected.plan.summary ||
                `${selected.sequenceName || "Outreach"}, ${streamLabel.toLowerCase()}. Follow-ups pause if they reply.`

              return (
                <div className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-[color:var(--app-border)] bg-[var(--app-card)]">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[color:var(--app-border)] px-5 py-4">
                    <div className="min-w-0 max-w-xl">
                      <h2 className="truncate text-xl font-semibold tracking-tight text-[var(--app-ink)]">
                        {selected.lead.organisation_name || selected.title}
                      </h2>
                      <p className="mt-1 text-[13px] leading-snug text-[color:var(--app-muted)]">{blurb}</p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => void onDeleteSavedPlan(selected.id)}
                        className="inline-flex h-9 items-center rounded-xl border border-[color:var(--app-border)] px-3 text-[12px] font-medium text-[var(--app-ink)]"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const lead = leads.find((l) => l.id === selected.lead.id)
                          if (lead) void onAskLeadAgent(lead)
                          else setNotice("Open Leads and use Ask agent on this contact to regenerate.")
                        }}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[color:var(--app-border)] px-3 text-[12px] font-medium"
                      >
                        <Sparkles className="size-3.5" />
                        Regenerate
                      </button>
                      {selected.status === "approved" && selected.sequenceId ? (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedSequenceId(selected.sequenceId!)
                            setNav("sequences")
                          }}
                          className="inline-flex h-9 items-center rounded-xl border border-[color:var(--app-border)] px-3.5 text-[12px] font-semibold text-[var(--app-ink)]"
                        >
                          Open sequence
                        </button>
                      ) : null}
                      <button
                        type="button"
                        disabled={planApproving || !selected.plan.steps.length}
                        onClick={() => void onApprovePlanAsSequence(selected)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#f04420] px-3.5 text-[12px] font-semibold text-white disabled:opacity-50"
                      >
                        {planApproving ? (
                          <LoaderCircle className="size-3.5 animate-spin" />
                        ) : (
                          <Check className="size-3.5" />
                        )}
                        {planApproving
                          ? "Creating…"
                          : selected.status === "approved"
                            ? "Recreate sequence"
                            : "Approve & create sequence"}
                      </button>
                    </div>
                  </div>

                  <div
                    className={cn(
                      "grid min-h-0 flex-1 gap-0 lg:grid-cols-[minmax(14rem,18rem)_minmax(0,1fr)]",
                      !planStepPreviewOpen && "lg:grid-cols-1",
                    )}
                  >
                    <div className="min-h-0 overflow-y-auto border-b border-[color:var(--app-border)] px-3 py-3 lg:border-b-0 lg:border-r">
                      <ol className="space-y-1">
                        {steps.map((step, index) => {
                          const on = index === stepIndex
                          return (
                            <li key={`${selected.id}-tl-${index}`}>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedPlanStepIndex(index)
                                  setPlanStepPreviewOpen(true)
                                }}
                                className={cn(
                                  "flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors",
                                  on
                                    ? "bg-[var(--app-panel)] ring-1 ring-[#f04420]/45"
                                    : "hover:bg-[var(--app-hover)]",
                                )}
                              >
                                <span className="mt-0.5 shrink-0 text-[12px] font-bold text-[#f04420]">
                                  Day {step.day}
                                </span>
                                <span className="min-w-0">
                                  <span className="block truncate text-[13px] font-medium text-[var(--app-ink)]">
                                    {step.title}
                                  </span>
                                  <span className="block text-[11px] capitalize text-[color:var(--app-muted)]">
                                    {step.channel || "Email"}
                                  </span>
                                </span>
                              </button>
                            </li>
                          )
                        })}
                      </ol>
                    </div>

                    {planStepPreviewOpen && activeStep ? (
                      <div className="relative min-h-0 overflow-y-auto p-4 sm:p-5">
                        <button
                          type="button"
                          aria-label="Close preview"
                          onClick={() => setPlanStepPreviewOpen(false)}
                          className="absolute right-3 top-3 grid size-8 place-items-center rounded-full bg-[var(--app-ink)]/80 text-white hover:bg-[var(--app-ink)]"
                        >
                          <X className="size-3.5" />
                        </button>
                        <div className="rounded-2xl border border-[color:var(--app-border)] bg-[var(--app-panel)] p-4 shadow-sm sm:p-5">
                          <div className="flex flex-wrap items-center justify-between gap-2 pr-8">
                            <p className="text-[14px] font-semibold text-[var(--app-ink)]">
                              Day {activeStep.day}: {activeStep.title}
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  const gmailOk = integrations.some((i) => i.provider === "gmail" && i.connected)
                                  if (!gmailOk) {
                                    setPluginsSearch("gmail")
                                    setNav("plugins")
                                    setNotice("Connect Gmail in Plugins so the agent can send test emails.")
                                    return
                                  }
                                  setNotice("Test send uses your connected Gmail mailbox.")
                                }}
                                className="inline-flex h-8 items-center rounded-lg border border-[color:var(--app-border)] px-2.5 text-[11px] font-medium"
                              >
                                Send test
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const lead = leads.find((l) => l.id === selected.lead.id)
                                  if (lead) void onAskLeadAgent(lead)
                                  else setNotice("Regenerate the plan to revise this email.")
                                }}
                                className="inline-flex h-8 items-center rounded-lg border border-[color:var(--app-border)] px-2.5 text-[11px] font-medium"
                              >
                                Edit email
                              </button>
                            </div>
                          </div>
                          {activeStep.subject ? (
                            <p className="mt-4 text-[15px] font-semibold text-[var(--app-ink)]">
                              {activeStep.subject}
                            </p>
                          ) : null}
                          <div className="mt-3 whitespace-pre-wrap text-[13px] leading-relaxed text-[var(--app-ink)]">
                            {activeStep.body}
                          </div>
                        </div>
                        {selected.plan.nextAction && stepIndex === 0 ? (
                          <p className="mt-3 text-[12px] text-[color:var(--app-muted)]">
                            <span className="font-semibold text-[#f04420]">Next action:</span>{" "}
                            {selected.plan.nextAction}
                          </p>
                        ) : null}
                      </div>
                    ) : (
                      <div className="hidden items-center justify-center p-8 text-[13px] text-[color:var(--app-muted)] lg:flex">
                        Select a day to preview the email.
                      </div>
                    )}
                  </div>
                </div>
              )
            })()}
          </div>
        ) : null}

        {oauthFail ? (
          <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm">
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="oauth-fail-title"
              className="w-full max-w-md overflow-hidden rounded-2xl border border-[color:var(--app-border)] bg-[var(--app-panel)] shadow-xl"
            >
              <div className="flex items-start gap-3 border-b border-[color:var(--app-border)] px-5 py-4">
                <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl bg-red-500/15 text-red-600">
                  <Mail className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <h2 id="oauth-fail-title" className="text-[15px] font-semibold text-[var(--app-ink)]">
                    {oauthFail.code === "access_denied"
                      ? "Google blocked this connection"
                      : "Couldn’t connect Google"}
                  </h2>
                  <p className="mt-0.5 text-[12px] text-[color:var(--app-muted)]">
                    {(oauthFail.provider || "gmail").replace(/_/g, " ")} · {oauthFail.code}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close"
                  onClick={() => setOauthFail(null)}
                  className="grid size-8 shrink-0 place-items-center rounded-lg text-[color:var(--app-muted)] hover:bg-[var(--app-hover)] hover:text-[var(--app-ink)]"
                >
                  <X className="size-4" />
                </button>
              </div>
              <div className="space-y-3 px-5 py-4 text-[13px] leading-relaxed text-[var(--app-ink)]">
                {oauthFail.code === "access_denied" ? (
                  <>
                    <p>
                      The app is still in Google <strong>Testing</strong> mode, so only approved test
                      users can connect.
                    </p>
                    <ol className="list-decimal space-y-1.5 pl-4 text-[12px] text-[color:var(--app-muted)]">
                      <li>
                        Open Google Cloud → <strong>APIs &amp; Services</strong> →{" "}
                        <strong>OAuth consent screen</strong>
                      </li>
                      <li>
                        Under <strong>Test users</strong>, add the Gmail you used to sign in
                      </li>
                      <li>Save, wait about a minute, then try Connect again</li>
                    </ol>
                  </>
                ) : (
                  <p className="text-[color:var(--app-muted)]">
                    {oauthFail.description ||
                      "Google returned an error before the connection finished. Try again, or check OAuth credentials in .env.local."}
                  </p>
                )}
                {oauthFail.description && oauthFail.code === "access_denied" ? (
                  <p className="rounded-xl bg-[var(--app-soft)] px-3 py-2 text-[11px] text-[color:var(--app-muted)]">
                    {oauthFail.description}
                  </p>
                ) : null}
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[color:var(--app-border)] px-5 py-3">
                <a
                  href="https://console.cloud.google.com/apis/credentials/consent"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-9 items-center rounded-xl border border-[color:var(--app-border)] px-3 text-[12px] font-medium text-[var(--app-ink)] hover:bg-[var(--app-hover)]"
                >
                  Open Google Console
                </a>
                <button
                  type="button"
                  onClick={() => {
                    const provider = oauthFail.provider || "gmail"
                    setOauthFail(null)
                    void openConnectModal(provider)
                  }}
                  className="inline-flex h-9 items-center rounded-xl bg-[#f04420] px-3 text-[12px] font-semibold text-white"
                >
                  Try again
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {notice || error ? (
          <div
            className="pointer-events-none fixed bottom-4 right-4 z-[80] flex w-[min(22rem,calc(100vw-1.5rem))] flex-col gap-2 sm:bottom-6 sm:right-6"
            aria-live="polite"
          >
            {notice ? (
              <div className="pointer-events-auto flex items-start gap-2 rounded-2xl border border-[color:var(--app-border)] border-l-[3px] border-l-emerald-500 bg-[var(--app-panel)] px-3.5 py-3 text-[13px] text-[var(--app-ink)] shadow-[0_12px_40px_rgba(0,0,0,0.28)]">
                <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-emerald-500/20 text-emerald-600">
                  <Check className="size-3.5" />
                </span>
                <p className="min-w-0 flex-1 leading-snug">{notice}</p>
                <button
                  type="button"
                  aria-label="Dismiss"
                  onClick={() => setNotice("")}
                  className="grid size-7 shrink-0 place-items-center rounded-lg text-[color:var(--app-muted)] hover:bg-[var(--app-hover)] hover:text-[var(--app-ink)]"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            ) : null}
            {error ? (
              <div className="pointer-events-auto flex items-start gap-2 rounded-2xl border border-[color:var(--app-border)] border-l-[3px] border-l-red-500 bg-[var(--app-panel)] px-3.5 py-3 text-[13px] text-[var(--app-ink)] shadow-[0_12px_40px_rgba(0,0,0,0.28)]">
                <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-red-500/20 text-red-600">
                  <X className="size-3.5" />
                </span>
                <p className="min-w-0 flex-1 leading-snug">{error}</p>
                <button
                  type="button"
                  aria-label="Dismiss"
                  onClick={() => setError("")}
                  className="grid size-7 shrink-0 place-items-center rounded-lg text-[color:var(--app-muted)] hover:bg-[var(--app-hover)] hover:text-[var(--app-ink)]"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            ) : null}
          </div>
        ) : null}

        {leadPlanOpen ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm">
            <div className="flex max-h-[min(42rem,90vh)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[color:var(--app-border)] bg-[var(--app-panel)] shadow-xl">
              <div className="flex items-start justify-between gap-3 border-b border-[color:var(--app-border)] px-5 py-4">
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[color:var(--app-faint)]">
                    Ask agent · outreach plan
                  </p>
                  <h3 className="mt-1 truncate text-lg font-semibold">
                    {leadPlanLead?.organisation_name || "Lead plan"}
                  </h3>
                  <p className="mt-0.5 text-[12px] text-[color:var(--app-muted)]">
                    {[leadPlanLead?.contact_name, leadPlanLead?.stream_name || "All streams"]
                      .filter(Boolean)
                      .join(" · ")}
                    {leadPlanMeta ? ` · ${leadPlanMeta}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close"
                  onClick={() => setLeadPlanOpen(false)}
                  className="grid size-8 shrink-0 place-items-center rounded-xl text-[color:var(--app-muted)] hover:bg-[var(--app-hover)] hover:text-[var(--app-ink)]"
                >
                  <X className="size-4" />
                </button>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
                {leadPlanBusy ? (
                  <div className="flex items-center gap-2 py-10 text-[13px] text-[color:var(--app-muted)]">
                    <LoaderCircle className="size-4 animate-spin text-[#f04420]" />
                    Building flow, timings, and content…
                  </div>
                ) : leadPlanError ? (
                  <p className="rounded-xl border border-[#e8a39a] bg-[#fde8e4] px-3 py-2 text-[12px] text-[#9b2c1f]">
                    {leadPlanError}
                  </p>
                ) : leadPlan ? (
                  <div className="space-y-4">
                    {leadPlan.summary ? (
                      <p className="text-[13px] leading-relaxed text-[var(--app-ink)]">{leadPlan.summary}</p>
                    ) : null}

                    <div className="grid gap-2 sm:grid-cols-3">
                      <div className="rounded-xl border border-[color:var(--app-border)] bg-[var(--app-soft)] px-3 py-2.5">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--app-faint)]">
                          Send time
                        </p>
                        <p className="mt-1 text-[14px] font-semibold">{leadPlan.sendTime || "—"}</p>
                      </div>
                      <div className="rounded-xl border border-[color:var(--app-border)] bg-[var(--app-soft)] px-3 py-2.5">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--app-faint)]">
                          Timezone
                        </p>
                        <p className="mt-1 text-[14px] font-semibold">{leadPlan.timezoneHint || "—"}</p>
                      </div>
                      <div className="rounded-xl border border-[color:var(--app-border)] bg-[var(--app-soft)] px-3 py-2.5 sm:col-span-1">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--app-faint)]">
                          Steps
                        </p>
                        <p className="mt-1 text-[14px] font-semibold">{leadPlan.steps.length}</p>
                      </div>
                    </div>

                    {leadPlan.scheduleNote ? (
                      <p className="rounded-xl border border-[color:var(--app-border)]/80 bg-[var(--app-soft)]/60 px-3 py-2 text-[12px] text-[color:var(--app-muted)]">
                        {leadPlan.scheduleNote}
                      </p>
                    ) : null}

                    <ol className="space-y-3">
                      {leadPlan.steps.map((step, index) => (
                        <li
                          key={`${step.day}-${step.title}-${index}`}
                          className="rounded-2xl border border-[color:var(--app-border)] bg-[var(--app-card)] p-3.5"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-lg bg-[#f04420]/12 px-2 text-[11px] font-bold text-[#f04420]">
                              D{step.day}
                            </span>
                            <p className="text-[13px] font-semibold text-[var(--app-ink)]">{step.title}</p>
                            <span className="rounded-full border border-[color:var(--app-border)] px-2 py-0.5 text-[10px] uppercase tracking-[0.08em] text-[color:var(--app-muted)]">
                              {step.channel}
                            </span>
                          </div>
                          {step.subject ? (
                            <p className="mt-2 text-[12px] text-[color:var(--app-muted)]">
                              <span className="font-medium text-[var(--app-ink)]">Subject:</span> {step.subject}
                            </p>
                          ) : null}
                          <p className="mt-2 whitespace-pre-wrap rounded-xl bg-[var(--app-soft)] px-3 py-2.5 text-[12px] leading-relaxed text-[var(--app-ink)]">
                            {step.body}
                          </p>
                        </li>
                      ))}
                    </ol>

                    {leadPlan.nextAction ? (
                      <div className="rounded-xl border border-[#f04420]/25 bg-[#f04420]/08 px-3.5 py-3">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#f04420]">
                          Next action
                        </p>
                        <p className="mt-1 text-[13px] font-medium text-[var(--app-ink)]">{leadPlan.nextAction}</p>
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <p className="py-8 text-center text-[13px] text-[color:var(--app-muted)]">No plan yet.</p>
                )}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[color:var(--app-border)] px-5 py-3">
                <div className="min-w-0 text-[11px] text-[color:var(--app-muted)]">
                  {leadPlanSaveNotice ? (
                    <span className="inline-flex items-center gap-1 text-emerald-600">
                      <Check className="size-3.5" />
                      {leadPlanSaveNotice}
                    </span>
                  ) : !integrations.some((i) => i.provider === "gmail" && i.connected) ? (
                    <button
                      type="button"
                      onClick={() => {
                        setLeadPlanOpen(false)
                        setPluginsSearch("gmail")
                        setNav("plugins")
                      }}
                      className="inline-flex items-center gap-1 font-medium text-[#f04420] hover:underline"
                    >
                      Connect Gmail to send this plan
                    </button>
                  ) : !integrations.some((i) => i.provider === "whatsapp" && i.connected) ? (
                    <button
                      type="button"
                      onClick={() => {
                        setLeadPlanOpen(false)
                        setPluginsSearch("whatsapp")
                        setNav("plugins")
                      }}
                      className="inline-flex items-center gap-1 font-medium text-[#f04420] hover:underline"
                    >
                      Connect WhatsApp for multi-channel
                    </button>
                  ) : (
                    <span>Save captures the full step flow for this lead under Plans.</span>
                  )}
                </div>
                <div className="flex flex-wrap justify-end gap-2">
                  {leadPlanLead?.id ? (
                    <button
                      type="button"
                      disabled={leadPlanBusy}
                      onClick={() => {
                        const lead = leads.find((l) => l.id === leadPlanLead.id)
                        if (lead) void onAskLeadAgent(lead)
                      }}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[color:var(--app-border)] px-3 text-[12px] font-medium disabled:opacity-50"
                    >
                      <Sparkles className="size-3.5" />
                      Regenerate
                    </button>
                  ) : null}
                  <button
                    type="button"
                    disabled={!leadPlan || leadPlanBusy || leadPlanSaving}
                    onClick={() => void onSaveLeadPlan()}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[color:var(--app-border)] bg-[var(--app-soft)] px-3 text-[12px] font-semibold disabled:opacity-50"
                  >
                    {leadPlanSaving ? (
                      <LoaderCircle className="size-3.5 animate-spin" />
                    ) : (
                      <Bookmark className="size-3.5" />
                    )}
                    {leadPlanSaving ? "Saving…" : "Save Plan"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLeadPlanOpen(false)
                      if (leadPlanSaveNotice) setNav("plans")
                    }}
                    className="inline-flex h-9 items-center rounded-xl bg-[#f04420] px-4 text-[12px] font-semibold text-white"
                  >
                    {leadPlanSaveNotice ? "View Plans" : "Close"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {connectOpen && connectSchema ? (
          <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm">
            <form
              onSubmit={submitConnectForm}
              className="max-h-[90svh] w-full max-w-lg overflow-auto rounded-[1.25rem] border border-[color:var(--app-border)] bg-[var(--app-card)] p-4 text-[var(--app-ink)] shadow-2xl"
            >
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
                        onChange={(e) => setConnectValues((c) => ({ ...c, [field.key]: e.target.value }))}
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
                        onChange={(e) => setConnectValues((c) => ({ ...c, [field.key]: e.target.value }))}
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
            </form>
          </div>
        ) : null}

        {planDefaultPrompt ? (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[color:var(--app-border)] bg-[var(--app-panel)] shadow-xl">
              <div className="px-5 py-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[color:var(--app-faint)]">
                  Sequence created
                </p>
                <h3 className="mt-1 text-lg font-semibold text-[var(--app-ink)]">
                  Use this sequence only for this lead?
                </h3>
                <p className="mt-2 text-[13px] leading-relaxed text-[color:var(--app-muted)]">
                  <span className="font-medium text-[var(--app-ink)]">{planDefaultPrompt.sequenceName}</span>{" "}
                  stays lead-specific for{" "}
                  <span className="font-medium text-[var(--app-ink)]">{planDefaultPrompt.leadName}</span>.
                  All other leads keep the workspace default until they get their own approved plan.
                </p>
              </div>
              <div className="flex flex-wrap justify-end gap-2 border-t border-[color:var(--app-border)] px-5 py-3">
                <button
                  type="button"
                  onClick={() => void onConfirmLeadDefaultSequence(false)}
                  className="inline-flex h-9 items-center rounded-xl border border-[color:var(--app-border)] px-3 text-[12px] font-medium"
                >
                  Keep for later
                </button>
                <button
                  type="button"
                  onClick={() => void onConfirmLeadDefaultSequence(true)}
                  className="inline-flex h-9 items-center rounded-xl bg-[#f04420] px-3.5 text-[12px] font-semibold text-white"
                >
                  Yes, assign to this lead
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {createPlanOpen ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm">
            <div className="flex max-h-[min(36rem,90vh)] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[color:var(--app-border)] bg-[var(--app-panel)] shadow-xl">
              <div className="flex items-start justify-between gap-3 border-b border-[color:var(--app-border)] px-5 py-4">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[color:var(--app-faint)]">
                    Create a Plan
                  </p>
                  <h3 className="mt-1 text-lg font-semibold">Pick a lead</h3>
                  <p className="mt-0.5 text-[12px] text-[color:var(--app-muted)]">
                    Ask agent builds the outreach flow — then Save Plan stores it here.
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close"
                  onClick={() => setCreatePlanOpen(false)}
                  className="grid size-8 shrink-0 place-items-center rounded-xl text-[color:var(--app-muted)] hover:bg-[var(--app-hover)]"
                >
                  <X className="size-4" />
                </button>
              </div>
              <div className="border-b border-[color:var(--app-border)] px-4 py-2.5">
                <label className="flex items-center gap-2 rounded-xl bg-[var(--app-input)] px-3 py-2">
                  <Search className="size-3.5 text-[color:var(--app-faint)]" />
                  <input
                    value={createPlanQuery}
                    onChange={(e) => setCreatePlanQuery(e.target.value)}
                    placeholder="Search organisation or contact…"
                    className="w-full bg-transparent text-[13px] outline-none placeholder:text-[color:var(--app-faint)]"
                  />
                </label>
              </div>
              <ul className="min-h-0 flex-1 overflow-y-auto">
                {leads
                  .filter((lead) => {
                    const q = createPlanQuery.trim().toLowerCase()
                    if (!q) return true
                    return [lead.organisation_name, lead.contact_name, lead.stream_name]
                      .filter(Boolean)
                      .some((v) => String(v).toLowerCase().includes(q))
                  })
                  .slice(0, 40)
                  .map((lead) => (
                    <li key={lead.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setCreatePlanOpen(false)
                          void onAskLeadAgent(lead)
                        }}
                        className="flex w-full flex-col gap-0.5 px-5 py-3 text-left hover:bg-[var(--app-hover)]"
                      >
                        <p className="truncate text-[13px] font-semibold">
                          {lead.organisation_name || "Untitled lead"}
                        </p>
                        <p className="truncate text-[11px] text-[color:var(--app-muted)]">
                          {[lead.contact_name, lead.stream_name || "All streams"].filter(Boolean).join(" · ")}
                        </p>
                      </button>
                    </li>
                  ))}
              </ul>
            </div>
          </div>
        ) : null}
      </SalesAgentShell>
    </div>
  )
}
