import type { ReactNode } from "react"
import { Link } from "react-router-dom"
import {
  BarChart3,
  CalendarCheck2,
  CalendarDays,
  CheckSquare,
  Inbox,
  Layers,
  LayoutDashboard,
  Map,
  NotebookPen,
  Puzzle,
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
  | "plans"
  | "calendar"
  | "approvals"
  | "streams"
  | "notepad"
  | "plugins"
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
  { id: "plans", label: "Plans", icon: Map, tone: "peach", group: "loop" },
  { id: "sequences", label: "Sequences", icon: CalendarCheck2, tone: "lilac", group: "loop" },
  { id: "replies", label: "Replies", icon: Inbox, tone: "lilac", group: "loop" },
  { id: "pipeline", label: "Pipeline", icon: Workflow, tone: "cream", group: "loop" },
  { id: "analytics", label: "Analytics", icon: BarChart3, tone: "mint", group: "loop" },
  { id: "today", label: "Today", icon: LayoutDashboard, tone: "mint", group: "desk" },
  { id: "approvals", label: "Approvals", icon: CheckSquare, tone: "peach", group: "desk" },
  { id: "calendar", label: "Calendar", icon: CalendarDays, tone: "peach", group: "desk" },
  { id: "streams", label: "Streams", icon: Layers, tone: "mint", group: "desk" },
  { id: "notepad", label: "Notepad", icon: NotebookPen, tone: "peach", group: "desk" },
  { id: "plugins", label: "Plugins", icon: Puzzle, tone: "lilac", group: "desk" },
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

/** CRM chrome — collapsed Agent loop rail (icon + label), same shell as /workspace. */
export function SalesAgentShell({
  active,
  onNavigate,
  badges = {},
  agentRunning = true,
  sentToday = 0,
  sendCap = 100,
  children,
}: Props) {
  const loop = nav.filter((item) => item.group === "loop")
  const desk = nav.filter((item) => item.group === "desk")
  const all = [...loop, ...desk]

  return (
    <AppShell
      activeNav="crm"
      compact
      sideRail="icons"
      title="AI Sales Agent"
      subtitle="Leads → Plans → Sequences → Replies → Pipeline → Analytics"
      sideTitle="Sales"
      sideSections={[
        {
          label: "Agent loop",
          items: loop.map((item) => ({
            id: item.id,
            title: item.label,
            icon: item.icon,
            meta: badges[item.id] != null ? `${badges[item.id]}` : undefined,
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
            meta: badges[item.id] != null ? `${badges[item.id]}` : undefined,
            onClick: () => onNavigate(item.id),
            active: active === item.id,
            tone: item.tone,
          })),
        },
      ]}
      tabs={all.map((item) => ({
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
            title={`Send quota ${sentToday}/${sendCap}`}
          >
            <span className={cn("size-1.5 rounded-full", agentRunning ? "bg-[#2f9e6b]" : "bg-[color:var(--app-faint)]")} />
            {agentRunning ? "Running" : "Paused"}
            <span className="tabular-nums text-[10px] opacity-80">
              {sentToday}/{sendCap}
            </span>
          </span>
          <Link
            to="/workspace"
            className="inline-flex h-8 items-center rounded-xl border border-[color:var(--app-border)] px-2.5 text-[11px] text-[color:var(--app-muted)] hover:bg-[var(--app-hover)] hover:text-[var(--app-ink)]"
          >
            Workspace
          </Link>
        </div>
      }
    >
      {children}
    </AppShell>
  )
}
