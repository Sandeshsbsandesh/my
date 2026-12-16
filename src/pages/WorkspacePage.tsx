import { useEffect, useState, type FormEvent } from "react"
import { Link } from "react-router-dom"
import { ArrowUpRight, Bot, Globe2, MessageSquare, Play } from "lucide-react"
import { AppCard, AppShell } from "../components/app/AppShell"
import { Seo } from "../components/Seo"
import { products } from "../data/site"
import { getStoredUser, inviteUser } from "../lib/auth-client"
import { getActiveWorkspace } from "../lib/workspaces"

function AdminInviteCard() {
  const user = getStoredUser()
  const workspace = getActiveWorkspace()
  const [email, setEmail] = useState("")
  const [name, setName] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [result, setResult] = useState<{ password: string; loginUrl: string; mailed: boolean } | null>(
    null,
  )

  if (!user?.isAdmin) return null

  async function onInvite(event: FormEvent) {
    event.preventDefault()
    setError("")
    setResult(null)
    setBusy(true)
    try {
      const payload = await inviteUser({
        email,
        name,
        workspaceSlug: workspace.slug,
        role: "member",
        loginOrigin: window.location.origin,
      })
      setResult({
        password: payload.credentials.password,
        loginUrl: payload.credentials.loginUrl,
        mailed: payload.mailed,
      })
      setEmail("")
      setName("")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invite failed")
    } finally {
      setBusy(false)
    }
  }

  return (
    <AppCard title="Invite teammate" className="mt-3" action={<span className="text-[11px] text-[#f04420]">Admin</span>}>
      <p className="text-[12px] text-[color:var(--app-muted)]">
        Signed in as platform admin <span className="font-medium text-[var(--app-ink)]">{user.email}</span>. Create a
        login and we email the password (or copy it if mail is offline).
      </p>
      <form onSubmit={onInvite} className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <input
          required
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="teammate@company.com"
          className="rounded-xl border border-[color:var(--app-border)] bg-[var(--app-input)] px-3 py-2 text-[12px] outline-none"
        />
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Name (optional)"
          className="rounded-xl border border-[color:var(--app-border)] bg-[var(--app-input)] px-3 py-2 text-[12px] outline-none"
        />
        <button
          type="submit"
          disabled={busy}
          className="rounded-xl bg-[#f04420] px-4 py-2 text-[12px] font-semibold text-white disabled:opacity-60"
        >
          {busy ? "Sending…" : "Send login"}
        </button>
      </form>
      {error ? <p className="mt-2 text-[12px] text-red-500">{error}</p> : null}
      {result ? (
        <div className="mt-3 rounded-xl bg-[var(--app-soft)] px-3 py-2 text-[12px] text-[var(--app-ink)]">
          <p>
            {result.mailed
              ? "Use the password below — SES accepted the send, but inbox delivery is unreliable."
              : "Mail offline — share these manually:"}
          </p>
          <p className="mt-1 font-mono text-[11px]">Password: {result.password}</p>
          <p className="font-mono text-[11px]">Login: {result.loginUrl}</p>
        </div>
      ) : null}
    </AppCard>
  )
}

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>
}

function InstallAppButton() {
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null)

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault()
      setPromptEvent(event as BeforeInstallPromptEvent)
    }
    const onInstalled = () => setPromptEvent(null)
    window.addEventListener("beforeinstallprompt", onPrompt)
    window.addEventListener("appinstalled", onInstalled)
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt)
      window.removeEventListener("appinstalled", onInstalled)
    }
  }, [])

  if (!promptEvent) return null

  return (
    <button
      type="button"
      onClick={() => {
        void promptEvent.prompt().finally(() => setPromptEvent(null))
      }}
      className="inline-flex h-10 items-center rounded-2xl border border-[color:var(--app-border)] px-4 text-sm font-medium text-[var(--app-ink)]"
    >
      Install app
    </button>
  )
}

const timeline = [
  { label: "Lead upload", span: "col-span-2", tone: "cream" as const, start: "Day 0" },
  { label: "AI qualify", span: "col-span-2", tone: "mint" as const, start: "Day 1" },
  { label: "Follow-ups", span: "col-span-3", tone: "lilac" as const, start: "Day 2–12" },
  { label: "Demo", span: "col-span-2", tone: "peach" as const, start: "Day 12" },
  { label: "Close", span: "col-span-2", tone: "cream" as const, start: "Day 20+" },
]

const checklist = [
  { title: "Connect tenant email / SMTP", done: false, due: "Soon" },
  { title: "Import NGO lead list", done: true, due: "Done" },
  { title: "Approve intro sequence", done: true, due: "Done" },
  { title: "Wire Azure cron to /api/crm/cron", done: false, due: "Today" },
  { title: "Enable reply detection", done: false, due: "Phase 2" },
]

export function WorkspacePage() {
  const workspace = getActiveWorkspace()
  return (
    <div>
      <Seo
        title="Zebriyo Workspace | Product hub"
        description="Zebriyo Workspace — dark product hub for Websites, AI Sales Agent, and business operations."
        path="/workspace"
        index={false}
      />
      <AppShell
        activeNav="websites"
        title={`${workspace.name || "Workspace"} hub`}
        subtitle="Welcome back. Manage products and business operations."
        tabs={[
          { id: "overview", label: "Overview", active: true },
          { id: "products", label: "Products" },
          { id: "team", label: "Team" },
          { id: "billing", label: "Billing" },
          { id: "reports", label: "Reporting" },
        ]}
        actions={
          <>
            <InstallAppButton />
            <Link
              to="/crm"
              className="inline-flex h-10 items-center gap-2 rounded-2xl bg-[#f04420] px-4 text-sm font-medium text-white"
            >
              Open Sales Agent
              <ArrowUpRight className="size-4" />
            </Link>
          </>
        }
        rightPanel={
          <>
            <AppCard title="Schedule">
              <p className="text-xs text-[color:var(--app-faint)]">March 2026</p>
              <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[10px] text-[color:var(--app-faint)]">
                {["S", "M", "T", "W", "T", "F", "S"].map((d) => (
                  <span key={d}>{d}</span>
                ))}
                {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => (
                  <span
                    key={day}
                    className={
                      day === 7
                        ? "grid place-items-center rounded-full bg-[#7c6cf0] py-1 font-semibold text-white"
                        : "py-1 text-[var(--app-ink)]/70"
                    }
                  >
                    {day}
                  </span>
                ))}
              </div>
            </AppCard>
            <AppCard title="Team pulse" className="flex-1">
              <div className="space-y-3">
                {[
                  { who: "System", text: "Cron ready — POST /api/crm/cron", tone: "bot" },
                  { who: "Sales Agent", text: "1 lead contacted · 6 jobs pending", tone: "agent" },
                  { who: "You", text: "Activate Azure timer when you deploy.", tone: "you" },
                ].map((msg) => (
                  <div key={msg.text} className="flex gap-2">
                    <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-[var(--app-soft-2)] text-[10px]">
                      {msg.who.slice(0, 1)}
                    </span>
                    <div
                      className={
                        msg.tone === "agent"
                          ? "rounded-2xl rounded-tl-md bg-[#7c6cf0] px-3 py-2 text-[12px] text-white"
                          : "rounded-2xl rounded-tl-md bg-[var(--app-input)] px-3 py-2 text-[12px] text-[var(--app-ink)]/75"
                      }
                    >
                      <p className="text-[10px] text-[color:var(--app-muted)]">{msg.who}</p>
                      <p className="mt-0.5">{msg.text}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex items-center gap-2 rounded-2xl bg-[var(--app-input)] px-3 py-2">
                <MessageSquare className="size-3.5 text-[color:var(--app-faint)]" />
                <input
                  className="w-full bg-transparent text-[12px] text-[var(--app-ink)] outline-none placeholder:text-[color:var(--app-faint)]"
                  placeholder="Ask the sales assistant…"
                  disabled
                />
              </div>
            </AppCard>
          </>
        }
      >
        <AdminInviteCard />

        <div className="mt-3 grid gap-3 lg:grid-cols-3">
          {products.map((product) => (
            <AppCard
              key={product.id}
              tone={product.id === "websites" ? "cream" : "mint"}
              className="min-h-[9.5rem]"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="grid size-9 place-items-center rounded-2xl bg-[var(--app-soft)]">
                  {product.id === "websites" ? <Globe2 className="size-4" /> : <Bot className="size-4" />}
                </span>
                <span className="rounded-full bg-[var(--app-soft)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]">
                  Active
                </span>
              </div>
              <h3 className="mt-4 text-base font-semibold tracking-tight">
                {product.id === "websites" ? "Website Management" : product.name}
              </h3>
              <p className="mt-1 text-[12px] opacity-65">{product.tagline}</p>
              <Link
                to={product.id === "websites" ? "/#make" : "/crm"}
                className="mt-4 inline-flex items-center gap-1 text-[12px] font-semibold"
              >
                Open dashboard <ArrowUpRight className="size-3.5" />
              </Link>
            </AppCard>
          ))}
          <AppCard tone="lilac" className="min-h-[9.5rem]">
            <div className="flex items-start justify-between gap-2">
              <span className="grid size-9 place-items-center rounded-2xl bg-[var(--app-soft)]">
                <Play className="size-4" />
              </span>
              <span className="rounded-full bg-[var(--app-soft)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]">
                Setup
              </span>
            </div>
            <h3 className="mt-4 text-base font-semibold tracking-tight">Combined Cron</h3>
            <p className="mt-1 text-[12px] opacity-65">Azure timer → POST /api/crm/cron</p>
            <Link to="/crm" className="mt-4 inline-flex items-center gap-1 text-[12px] font-semibold">
              Configure in CRM <ArrowUpRight className="size-3.5" />
            </Link>
          </AppCard>
        </div>

        <AppCard title="Revenue operations timeline" className="mt-3" action={<span className="text-[11px] text-[color:var(--app-faint)]">Sample flow</span>}>
          <div className="mb-3 flex gap-4 overflow-x-auto text-[10px] text-[color:var(--app-faint)]">
            {["Day 0", "Day 2", "Day 5", "Day 12", "Day 20", "Day 30"].map((d) => (
              <span key={d} className="shrink-0">
                {d}
              </span>
            ))}
          </div>
          <div className="grid grid-cols-11 gap-2">
            {timeline.map((item) => (
              <div
                key={item.label}
                className={`${item.span} rounded-2xl px-3 py-3 ${
                  item.tone === "cream"
                    ? "bg-[#f3efe4] text-[var(--app-chip-ink)]"
                    : item.tone === "mint"
                      ? "bg-[#d8f0e4] text-[var(--app-chip-ink)]"
                      : item.tone === "lilac"
                        ? "bg-[var(--app-chip)] text-[var(--app-chip-ink)]"
                        : "bg-[#f6dfd0] text-[var(--app-chip-ink)]"
                }`}
              >
                <p className="text-[10px] opacity-55">{item.start}</p>
                <p className="mt-1 text-[12px] font-semibold">{item.label}</p>
              </div>
            ))}
          </div>
        </AppCard>

        <div className="mt-3 grid gap-3 lg:grid-cols-[1.25fr_0.75fr]">
          <AppCard title="Setup checklist">
            <ul className="space-y-2.5">
              {checklist.map((item) => (
                <li key={item.title} className="flex items-center justify-between gap-3 rounded-2xl bg-[var(--app-soft-2)] px-3 py-2.5">
                  <label className="flex items-center gap-2.5 text-[13px]">
                    <input type="checkbox" checked={item.done} readOnly className="accent-[#f04420]" />
                    <span className={item.done ? "text-[color:var(--app-muted)] line-through" : ""}>{item.title}</span>
                  </label>
                  <span className="text-[11px] text-[color:var(--app-faint)]">{item.due}</span>
                </li>
              ))}
            </ul>
          </AppCard>
          <AppCard title="Product load" tone="peach">
            <div className="flex h-40 items-end justify-between gap-2 px-1">
              {[
                { name: "Web", h: "45%" },
                { name: "CRM", h: "82%" },
                { name: "Cron", h: "60%" },
                { name: "Mail", h: "28%" },
                { name: "AI", h: "55%" },
              ].map((bar) => (
                <div key={bar.name} className="flex flex-1 flex-col items-center gap-2">
                  <div className="flex h-28 w-full items-end rounded-xl bg-[var(--app-soft)] p-1">
                    <div className="w-full rounded-lg bg-[var(--app-ink)]" style={{ height: bar.h }} />
                  </div>
                  <span className="text-[10px] font-medium opacity-70">{bar.name}</span>
                </div>
              ))}
            </div>
          </AppCard>
        </div>
      </AppShell>
    </div>
  )
}
