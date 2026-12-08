import type { ReactNode } from "react"
import { Link } from "react-router-dom"
import {
  BarChart3,
  Bot,
  CalendarCheck2,
  CalendarDays,
  CheckSquare,
  Inbox,
  LayoutDashboard,
  Settings,
  UserCog,
  Users,
  Workflow,
} from "lucide-react"
import { AppShell } from "../app/AppShell"
import { cn } from "../../lib/cn"

export type SalesNav =
  | "today"
  | "leads"
  | "sequences"
  | "replies"
  | "pipeline"
  | "analytics"
  | "calendar"
  | "approvals"
  | "users"
  | "settings"

/** Product spine first, then supporting desk tools. */
const nav: Array<{
  id: SalesNav
  label: string
  icon: typeof Users
  tone: "cream" | "mint" | "lilac" | "peach"
  group: "loop" | "desk"
}> = [
  { id: "leads", label: "Leads", icon: Users, tone: "cream", group: "loop" },
  { id: "sequences", label: "Sequences", icon: CalendarCheck2, tone: "lilac", group: "loop" },
  { id: "replies", label: "Replies", icon: Inbox, tone: "lilac", group: "loop" },
  { id: "pipeline", label: "Pipeline", icon: Workflow, tone: "cream", group: "loop" },
  { id: "analytics", label: "Analytics", icon: BarChart3, tone: "mint", group: "loop" },
  { id: "today", label: "Today", icon: LayoutDashboard, tone: "mint", group: "desk" },
  { id: "approvals", label: "Approvals", icon: CheckSquare, tone: "peach", group: "desk" },
  { id: "calendar", label: "Calendar", icon: CalendarDays, tone: "peach", group: "desk" },
  { id: "users", label: "Users", icon: UserCog, tone: "lilac", group: "desk" },
  { id: "settings", label: "Settings", icon: Settings, tone: "cream", group: "desk" },
]

type Props = {
  active: SalesNav
  onNavigate: (id: SalesNav) => void
  badges?: Partial<Record<SalesNav, number>>
  agentRunning?: boolean
  sentToday?: number
  sendCap?: number
  children: ReactNode
}

/** CRM chrome — same workspace shell + light/dark theme as /workspace. */
export function SalesAgentShell({
  active,
  onNavigate,
  badges = {},
  agentRunning = true,
  sentToday = 0,
  sendCap = 100,
  children,
}: Props) {
  const progress = Math.min(100, Math.round((sentToday / Math.max(sendCap, 1)) * 100))
  const iconRail = active === "sequences"
  const loop = nav.filter((item) => item.group === "loop")
  const desk = nav.filter((item) => item.group === "desk")

  return (
    <AppShell
      activeNav="crm"
      compact
      sideRail={iconRail ? "icons" : "full"}
      rightRail={iconRail ? "icons" : "full"}
      title="AI Sales Agent"
      subtitle="Leads → Sequences → Replies → Pipeline → Analytics"
      sideTitle="Sales"
      sideSections={[
        {
          label: "Agent loop",
          items: loop.map((item) => ({
            id: item.id,
            title: item.label,
            icon: item.icon,
            meta:
              item.id === "leads"
                ? "Who"
                : item.id === "sequences"
                  ? "What the agent does"
                  : item.id === "replies"
                    ? "What came back"
                    : item.id === "pipeline"
                      ? "Where the deal is"
                      : "What's working",
            onClick: () => onNavigate(item.id),
            active: active === item.id,
            tone: item.tone,
          })),
        },
        {
          label: "Desk",
          items: desk.map((item) => ({
            id: item.id,
            title: item.label,
            icon: item.icon,
            meta:
              item.id === "users"
                ? "Team access"
                : badges[item.id]
                  ? `${badges[item.id]}`
                  : undefined,
            onClick: () => onNavigate(item.id),
            active: active === item.id,
            tone: item.tone,
          })),
        },
      ]}
      tabs={[...loop, ...desk].map((item) => ({
        id: item.id,
        label: badges[item.id] ? `${item.label} (${badges[item.id]})` : item.label,
        active: active === item.id,
        onClick: () => onNavigate(item.id),
      }))}
      actions={
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-xl px-2.5 text-[11px] font-medium",
              agentRunning ? "bg-[#d8f0e4] text-[#1c1f2a]" : "bg-[var(--app-soft-2)] text-[color:var(--app-muted)]",
            )}
          >
            <span className={cn("size-1.5 rounded-full", agentRunning ? "bg-[#2f9e6b]" : "bg-[color:var(--app-faint)]")} />
            {agentRunning ? "Running" : "Paused"}
          </span>
          <Link
            to="/workspace"
            className="inline-flex h-8 items-center rounded-xl border border-[color:var(--app-border)] px-2.5 text-[11px] text-[color:var(--app-muted)] hover:bg-[var(--app-hover)] hover:text-[var(--app-ink)]"
          >
            Workspace
          </Link>
        </div>
      }
      rightPanel={
        iconRail ? (
          <div className="flex h-full flex-col items-center gap-2 rounded-[1.25rem] bg-[var(--app-card)] px-1.5 py-3 text-[var(--app-ink)]">
            <span
              className="grid size-9 place-items-center rounded-2xl bg-[#f04420]/15 text-[#f04420]"
              title={`Send quota ${sentToday}/${sendCap}`}
            >
              <Bot className="size-4" />
            </span>
            <div className="h-1 w-7 overflow-hidden rounded-full bg-[var(--app-soft-2)]" title={`${progress}% used`}>
              <div
                className="h-full rounded-full bg-[linear-gradient(90deg,#f04420,#7c6cf0)]"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="my-1 h-px w-7 bg-[color:var(--app-border)]" />
            <ul className="app-sidebar-scroll flex min-h-0 flex-1 flex-col items-center gap-1 overflow-y-auto overscroll-contain">
              {[...loop, ...desk].map((item) => {
                const Icon = item.icon
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      title={item.label}
                      aria-label={item.label}
                      onClick={() => onNavigate(item.id)}
                      className={cn(
                        "relative grid size-9 place-items-center rounded-xl transition-colors",
                        active === item.id
                          ? "bg-[var(--app-active-bg)] text-[var(--app-active-fg)]"
                          : "text-[color:var(--app-muted)] hover:bg-[var(--app-hover)] hover:text-[var(--app-ink)]",
                      )}
                    >
                      <Icon className="size-3.5" />
                      {badges[item.id] ? (
                        <span className="absolute -right-0.5 -top-0.5 grid min-w-3.5 place-items-center rounded-full bg-[#f04420] px-0.5 text-[8px] font-semibold text-white">
                          {badges[item.id]}
                        </span>
                      ) : null}
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        ) : (
          <div className="flex h-full flex-col gap-3">
            <div className="rounded-[1.25rem] bg-[var(--app-card)] p-4 text-[var(--app-ink)]">
              <div className="flex items-center gap-2">
                <span className="grid size-9 place-items-center rounded-2xl bg-[#f04420]/15 text-[#f04420]">
                  <Bot className="size-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold">Send quota</p>
                  <p className="text-[11px] text-[color:var(--app-faint)]">Today’s approved sends</p>
                </div>
              </div>
              <div className="mt-4">
                <div className="mb-1.5 flex justify-between text-[11px] text-[color:var(--app-muted)]">
                  <span>Used</span>
                  <span className="tabular-nums text-[var(--app-ink)]">
                    {sentToday}/{sendCap}
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-[var(--app-soft-2)]">
                  <div
                    className="h-full rounded-full bg-[linear-gradient(90deg,#f04420,#7c6cf0)]"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            </div>
            <div className="flex min-h-0 flex-1 flex-col rounded-[1.25rem] bg-[var(--app-card)] p-4 text-[var(--app-ink)]">
              <p className="shrink-0 text-sm font-semibold">Agent loop</p>
              <p className="mt-1 shrink-0 text-[11px] text-[color:var(--app-faint)]">Who → does → replies → deal → proof</p>
              <ul className="app-sidebar-scroll mt-3 min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain pr-0.5">
                {[...loop, ...desk].map((item) => {
                  const Icon = item.icon
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => onNavigate(item.id)}
                        className={cn(
                          "flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[12px] transition-colors",
                          active === item.id
                            ? "bg-[var(--app-active-bg)] text-[var(--app-active-fg)]"
                            : "text-[color:var(--app-muted)] hover:bg-[var(--app-hover)] hover:text-[var(--app-ink)]",
                        )}
                      >
                        <Icon className="size-3.5 shrink-0" />
                        <span className="flex-1">{item.label}</span>
                        {badges[item.id] ? (
                          <span
                            className={cn(
                              "min-w-5 rounded-full px-1.5 py-0.5 text-center text-[10px] font-semibold",
                              active === item.id
                                ? "bg-[#f04420] text-white"
                                : "bg-[var(--app-soft-2)] text-[var(--app-ink)]",
                            )}
                          >
                            {badges[item.id]}
                          </span>
                        ) : null}
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
          </div>
        )
      }
    >
      {children}
    </AppShell>
  )
}
