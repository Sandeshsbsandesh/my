import { ArrowRight, BarChart3, GitBranch, Inbox, Map, Users, Workflow } from "lucide-react"
import { cn } from "../../lib/cn"
import type { SalesNav } from "./SalesAgentShell"

const STEPS: Array<{
  id: SalesNav
  label: string
  who: string
  icon: typeof Users
}> = [
  { id: "leads", label: "Leads", who: "Who", icon: Users },
  { id: "plans", label: "Plans", who: "Saved outreach", icon: Map },
  { id: "sequences", label: "Sequences", who: "What the agent does", icon: GitBranch },
  { id: "replies", label: "Replies", who: "What came back", icon: Inbox },
  { id: "pipeline", label: "Pipeline", who: "Where the deal is", icon: Workflow },
  { id: "analytics", label: "Analytics", who: "What's working", icon: BarChart3 },
]

type Props = {
  active: SalesNav
  onNavigate: (id: SalesNav) => void
  counts?: Partial<Record<SalesNav, number | string>>
  compact?: boolean
}

/** Product spine: Leads → Plans → Sequences → Replies → Pipeline → Analytics */
export function AgentFlowStrip({ active, onNavigate, counts = {}, compact = false }: Props) {
  return (
    <div
      className={cn(
        "overflow-x-auto rounded-[1.25rem] border border-[color:var(--app-border)] bg-[var(--app-card)]",
        compact ? "px-2.5 py-2" : "px-3 py-2.5",
      )}
    >
      <div className="flex min-w-max items-center gap-1">
        {STEPS.map((step, index) => {
          const Icon = step.icon
          const on = active === step.id
          const count = counts[step.id]
          return (
            <div key={step.id} className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onNavigate(step.id)}
                className={cn(
                  "flex items-center gap-2 rounded-xl px-2.5 py-2 text-left transition-colors",
                  on
                    ? "bg-[var(--app-active-bg)] text-[var(--app-active-fg)]"
                    : "text-[var(--app-ink)] hover:bg-[var(--app-hover)]",
                )}
              >
                <span
                  className={cn(
                    "grid size-7 place-items-center rounded-lg",
                    on ? "bg-[#f04420] text-white" : "bg-[var(--app-soft-2)]",
                  )}
                >
                  <Icon className="size-3.5" />
                </span>
                <span className="min-w-0">
                  <span className="flex items-center gap-1.5">
                    <span className="text-[12px] font-semibold">{step.label}</span>
                    {count != null && count !== "" ? (
                      <span
                        className={cn(
                          "rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums",
                          on ? "bg-[#f04420] text-white" : "bg-[var(--app-soft-2)] text-[color:var(--app-muted)]",
                        )}
                      >
                        {count}
                      </span>
                    ) : null}
                  </span>
                  {!compact ? (
                    <span className={cn("block text-[10px]", on ? "opacity-60" : "text-[color:var(--app-faint)]")}>
                      {step.who}
                    </span>
                  ) : null}
                </span>
              </button>
              {index < STEPS.length - 1 ? (
                <ArrowRight className="mx-0.5 size-3.5 shrink-0 text-[color:var(--app-faint)]" aria-hidden="true" />
              ) : null}
            </div>
          )
        })}
      </div>
    </div>
  )
}
