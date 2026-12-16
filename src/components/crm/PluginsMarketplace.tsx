import { useMemo, useState } from "react"
import {
  CalendarDays,
  Check,
  FileSpreadsheet,
  FormInput,
  Globe2,
  BriefcaseBusiness,
  Mail,
  MessageCircle,
  Plus,
  Search,
  Share2,
  Sparkles,
  Workflow,
} from "lucide-react"
import { cn } from "../../lib/cn"
import { AppLoader } from "../app/AppLoader"

export type PluginIntegration = {
  provider: string
  name: string
  group: string
  description: string
  vendor?: string
  kind?: string
  connected: boolean
  comingSoon?: boolean
  oauthRedirect?: boolean
  hasSchema?: boolean
  status: string
  isStub?: boolean
  accountName?: string | null
  reconnectMessage?: string | null
}

type FilterId = "all" | "connectors" | "skills"

type Props = {
  integrations: PluginIntegration[]
  loading?: boolean
  busyProvider?: string | null
  initialQuery?: string
  onConnect: (provider: string) => void
  onDisconnect: (provider: string, name: string) => void
}

const MOST_USED = [
  "gmail",
  "google_calendar",
  "whatsapp",
  "google_sheets",
  "meta_ads",
  "website_forms",
  "linkedin",
  "google_analytics",
]

function pluginIcon(provider: string) {
  switch (provider) {
    case "gmail":
      return Mail
    case "google_calendar":
      return CalendarDays
    case "whatsapp":
      return MessageCircle
    case "google_sheets":
      return FileSpreadsheet
    case "website_forms":
      return FormInput
    case "linkedin":
      return BriefcaseBusiness
    case "zapier":
      return Workflow
    case "instagram":
    case "facebook":
    case "meta_ads":
      return Share2
    case "google_search_console":
    case "google_analytics":
    case "google_business":
    case "google_ads":
      return Globe2
    default:
      return Sparkles
  }
}

function statusLabel(item: PluginIntegration) {
  if (item.comingSoon || item.status === "coming_soon") return "Coming soon"
  if (item.connected && item.isStub) return "Demo"
  if (item.connected) return "Connected"
  if (item.status === "reconnect_required") return "Reconnect"
  return "Not connected"
}

export function PluginsMarketplace({
  integrations,
  loading,
  busyProvider,
  initialQuery = "",
  onConnect,
  onDisconnect,
}: Props) {
  const [query, setQuery] = useState(initialQuery)
  const [filter, setFilter] = useState<FilterId>("all")

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return integrations.filter((item) => {
      const kind = (item.kind || "connector").toLowerCase()
      if (filter === "connectors" && kind !== "connector") return false
      if (filter === "skills" && kind !== "skill") return false
      if (!q) return true
      return [item.name, item.description, item.provider, item.vendor, item.group]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    })
  }, [integrations, query, filter])

  const yours = filtered.filter((i) => i.connected)
  const mostUsed = filtered
    .filter((i) => MOST_USED.includes(i.provider))
    .sort((a, b) => MOST_USED.indexOf(a.provider) - MOST_USED.indexOf(b.provider))
  const rest = filtered.filter((i) => !MOST_USED.includes(i.provider) && !i.connected)

  function PluginRow({ item, emphasize }: { item: PluginIntegration; emphasize?: boolean }) {
    const Icon = pluginIcon(item.provider)
    const soon = item.comingSoon || item.status === "coming_soon"
    const canConnect = !soon && item.hasSchema !== false
    return (
      <div
        className={cn(
          "flex items-start gap-3 rounded-2xl border border-[color:var(--app-border)] bg-[var(--app-card)] px-3.5 py-3",
          emphasize && "bg-[var(--app-soft)]",
        )}
      >
        <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl bg-[var(--app-soft-2)] text-[var(--app-ink)]">
          <Icon className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="truncate text-[13px] font-semibold text-[var(--app-ink)]">{item.name}</p>
            {item.connected ? (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-emerald-700">
                <Check className="size-2.5" />
                {statusLabel(item)}
              </span>
            ) : soon ? (
              <span className="rounded-full bg-[var(--app-soft-2)] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-[color:var(--app-muted)]">
                Coming soon
              </span>
            ) : null}
          </div>
          <p className="mt-0.5 text-[12px] leading-snug text-[color:var(--app-muted)]">{item.description}</p>
          <p className="mt-1 text-[11px] text-[color:var(--app-faint)]">
            {(item.kind || "connector") === "skill" ? "Skill" : "Connector"} · By {item.vendor || "Partner"}
            {item.accountName ? ` · ${item.accountName}` : ""}
          </p>
          {item.reconnectMessage ? (
            <p className="mt-1.5 text-[11px] text-[#8a5a12]">{item.reconnectMessage}</p>
          ) : null}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          {soon ? (
            <span className="inline-flex h-8 items-center rounded-xl border border-[color:var(--app-border)] px-2.5 text-[11px] text-[color:var(--app-muted)]">
              Soon
            </span>
          ) : item.connected ? (
            <button
              type="button"
              disabled={busyProvider === item.provider}
              onClick={() => onDisconnect(item.provider, item.name)}
              className="inline-flex h-8 items-center rounded-xl border border-[color:var(--app-border)] px-2.5 text-[11px] font-medium disabled:opacity-50"
            >
              Disconnect
            </button>
          ) : (
            <button
              type="button"
              disabled={!canConnect || busyProvider === item.provider}
              onClick={() => onConnect(item.provider)}
              className="inline-flex h-8 items-center gap-1 rounded-xl bg-[#f04420] px-2.5 text-[11px] font-semibold text-white disabled:opacity-50"
            >
              {busyProvider === item.provider ? (
                "…"
              ) : item.provider === "gmail" || item.provider === "google_calendar" || item.oauthRedirect ? (
                "Connect"
              ) : (
                <>
                  <Plus className="size-3.5" />
                  Add
                </>
              )}
            </button>
          )}
          {item.connected ? (
            <button
              type="button"
              disabled={busyProvider === item.provider}
              onClick={() => onConnect(item.provider)}
              className="text-[10px] font-medium text-[color:var(--app-muted)] hover:text-[var(--app-ink)] disabled:opacity-50"
            >
              Update
            </button>
          ) : null}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[var(--app-ink)]">Plugins</h1>
        <p className="mt-0.5 text-[12px] text-[color:var(--app-muted)]">
          Connectors and skills the sales agent can use — email, calendar, WhatsApp, and more.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <label className="flex min-w-[14rem] flex-1 items-center gap-2 rounded-2xl border border-[color:var(--app-border)] bg-[var(--app-input)] px-3 py-2">
          <Search className="size-3.5 shrink-0 text-[color:var(--app-faint)]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search"
            className="w-full bg-transparent text-[13px] outline-none placeholder:text-[color:var(--app-faint)]"
          />
        </label>
        {(
          [
            ["all", "All"],
            ["connectors", "Connectors"],
            ["skills", "Skills"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setFilter(id)}
            className={cn(
              "inline-flex h-9 items-center rounded-full border px-3 text-[12px] font-medium",
              filter === id
                ? "border-[var(--app-ink)] bg-[var(--app-ink)] text-white"
                : "border-[color:var(--app-border)] bg-[var(--app-card)] text-[var(--app-ink)] hover:bg-[var(--app-hover)]",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="min-h-[12rem] rounded-2xl border border-[color:var(--app-border)] bg-[var(--app-card)]">
          <AppLoader label="Loading plugins…" />
        </div>
      ) : (
        <>
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-[13px] font-semibold text-[var(--app-ink)]">Your plugins</h2>
              <span className="text-[11px] text-[color:var(--app-faint)]">{yours.length}</span>
            </div>
            {yours.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-[color:var(--app-border)] px-4 py-6 text-center text-[12px] text-[color:var(--app-muted)]">
                Nothing connected yet — add Gmail or WhatsApp to let the agent send and reply.
              </p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {yours.map((item) => (
                  <PluginRow key={item.provider} item={item} />
                ))}
              </div>
            )}
          </section>

          <section className="space-y-2">
            <h2 className="text-[13px] font-semibold text-[var(--app-ink)]">Most used</h2>
            <div className="grid gap-2 sm:grid-cols-2">
              {mostUsed.map((item) => (
                <PluginRow key={item.provider} item={item} emphasize={!item.connected} />
              ))}
            </div>
          </section>

          {rest.length ? (
            <section className="space-y-2">
              <h2 className="text-[13px] font-semibold text-[var(--app-ink)]">More connectors</h2>
              <div className="grid gap-2 sm:grid-cols-2">
                {rest.map((item) => (
                  <PluginRow key={item.provider} item={item} />
                ))}
              </div>
            </section>
          ) : null}
        </>
      )}
    </div>
  )
}
