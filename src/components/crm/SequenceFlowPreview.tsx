import { useMemo, useState, type ReactNode } from "react"
import { Bot, Mail, Play, Sparkles, Zap } from "lucide-react"
import { cn } from "../../lib/cn"

export type FlowStep = {
  delayDays: number
  promptKey: string
  label: string
}

type DraftPreview = {
  subject: string
  body: string
  why: string
}

type Props = {
  name: string
  steps: FlowStep[]
  previewFor: (step: FlowStep) => DraftPreview
  className?: string
}

/** n8n-style agent flow canvas + email draft preview. */
export function SequenceFlowPreview({ name, steps, previewFor, className }: Props) {
  const [active, setActive] = useState(0)
  const safeIndex = Math.min(active, Math.max(steps.length - 1, 0))
  const activeStep = steps[safeIndex]
  const draft = useMemo(
    () => (activeStep ? previewFor(activeStep) : null),
    [activeStep, previewFor],
  )

  return (
    <div className={cn("grid gap-4", className)}>
      <div className="sequence-flow relative min-h-[18rem] overflow-hidden rounded-[1.25rem] border border-[color:var(--app-border)] bg-[var(--app-input)]">
        <div className="sequence-flow__grid absolute inset-0" aria-hidden="true" />
        <div className="relative z-[1] flex items-center justify-between gap-3 border-b border-[color:var(--app-border)] px-5 py-3.5">
          <div className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-xl bg-[#f04420]/15 text-[#f04420]">
              <Bot className="size-4" />
            </span>
            <div>
              <p className="text-[13px] font-semibold tracking-tight">{name || "Sequence"}</p>
              <p className="text-[11px] text-[color:var(--app-faint)]">Agent flow preview</p>
            </div>
          </div>
          <span className="rounded-full bg-[var(--app-soft-2)] px-2.5 py-1 text-[11px] font-medium text-[color:var(--app-muted)]">
            {steps.length} nodes
          </span>
        </div>

        <div className="relative z-[1] overflow-x-auto px-6 py-8">
          <div className="flex min-w-max items-stretch gap-1">
            <FlowNode
              tone="trigger"
              active={false}
              title="Trigger"
              meta="Lead created"
              icon={<Zap className="size-4" />}
            />
            <FlowConnector label="start" />
            {steps.map((step, index) => (
              <div key={`${step.promptKey}-${index}`} className="flex items-stretch">
                <FlowNode
                  tone="email"
                  active={index === safeIndex}
                  title={step.label || step.promptKey}
                  meta={`Day ${step.delayDays} · ${step.promptKey}`}
                  icon={<Mail className="size-4" />}
                  onClick={() => setActive(index)}
                />
                {index < steps.length - 1 ? (
                  <FlowConnector label={`+${Math.max(0, steps[index + 1].delayDays - step.delayDays)}d`} />
                ) : null}
              </div>
            ))}
            <FlowConnector label="done" />
            <FlowNode
              tone="end"
              active={false}
              title="Hand off"
              meta="Reply / meeting"
              icon={<Sparkles className="size-4" />}
            />
          </div>
        </div>

        <div className="relative z-[1] border-t border-[color:var(--app-border)] px-5 py-3 text-[11px] text-[color:var(--app-faint)]">
          Click a mail node to preview the agent draft — same idea as inspecting an n8n node.
        </div>
      </div>

      <div className="flex min-h-[16rem] flex-col rounded-[1.25rem] border border-[color:var(--app-border)] bg-[var(--app-card)]">
        <div className="flex items-center justify-between gap-3 border-b border-[color:var(--app-border)] px-5 py-3.5">
          <div className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-xl bg-[var(--app-soft-2)] text-[var(--app-ink)]">
              <Play className="size-4" />
            </span>
            <div>
              <p className="text-[13px] font-semibold">Node preview</p>
              <p className="text-[11px] text-[color:var(--app-faint)]">
                {activeStep ? `Step ${safeIndex + 1} · Day ${activeStep.delayDays}` : "Select a step"}
              </p>
            </div>
          </div>
          {activeStep ? (
            <span className="rounded-full bg-[#f04420]/15 px-2.5 py-1 text-[11px] font-semibold text-[#f04420]">
              {activeStep.promptKey}
            </span>
          ) : null}
        </div>

        {draft && activeStep ? (
          <div className="grid flex-1 gap-4 p-5 lg:grid-cols-2">
            <div className="rounded-2xl bg-[var(--app-soft)] px-4 py-3.5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--app-faint)]">
                Subject
              </p>
              <p className="mt-2 text-[14px] font-medium leading-snug">{draft.subject}</p>
              <p className="mt-3 text-[12px] text-[color:var(--app-faint)]">
                <span className="font-medium text-[var(--app-ink)]">Why: </span>
                {draft.why}
              </p>
            </div>
            <div className="rounded-2xl border border-[color:var(--app-border)] bg-[var(--app-input)] px-4 py-3.5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--app-faint)]">
                Draft body
              </p>
              <pre className="mt-2 whitespace-pre-wrap font-sans text-[13px] leading-relaxed text-[color:var(--app-muted)]">
                {draft.body}
              </pre>
            </div>
          </div>
        ) : (
          <div className="grid flex-1 place-items-center p-8 text-center text-[13px] text-[color:var(--app-muted)]">
            Select a mail node to inspect the agent message.
          </div>
        )}
      </div>
    </div>
  )
}

function FlowNode({
  title,
  meta,
  icon,
  tone,
  active,
  onClick,
}: {
  title: string
  meta: string
  icon: ReactNode
  tone: "trigger" | "email" | "end"
  active: boolean
  onClick?: () => void
}) {
  const interactive = Boolean(onClick)
  return (
    <button
      type="button"
      disabled={!interactive}
      onClick={onClick}
      className={cn(
        "sequence-flow__node flex w-[12.5rem] shrink-0 flex-col rounded-[1.15rem] border px-4 py-3.5 text-left transition-all disabled:opacity-100",
        tone === "trigger" && "border-emerald-400/35 bg-emerald-400/10",
        tone === "end" && "border-[#7c6cf0]/35 bg-[#7c6cf0]/10",
        tone === "email" && "border-[color:var(--app-border)] bg-[var(--app-card)]",
        active && "border-[#f04420]/55 bg-[#f04420]/10 shadow-[0_0_0_1px_rgba(240,68,32,0.25)]",
        interactive ? "cursor-pointer hover:border-[#f04420]/40" : "cursor-default",
      )}
    >
      <div className="flex items-center gap-2.5">
        <span
          className={cn(
            "grid size-8 place-items-center rounded-xl",
            tone === "trigger" && "bg-emerald-400/20 text-emerald-300",
            tone === "end" && "bg-[#7c6cf0]/20 text-[#b7aef5]",
            tone === "email" &&
              (active ? "bg-[#f04420]/15 text-[#f04420]" : "bg-[var(--app-soft-2)] text-[var(--app-ink)]"),
          )}
        >
          {icon}
        </span>
        <p className="truncate text-[11px] font-semibold uppercase tracking-[0.1em] text-[color:var(--app-faint)]">
          {tone === "email" ? "Email" : tone === "trigger" ? "Trigger" : "Output"}
        </p>
      </div>
      <p className="mt-3 line-clamp-2 text-[13px] font-semibold leading-snug text-[var(--app-ink)]">{title}</p>
      <p className="mt-1.5 truncate text-[11px] text-[color:var(--app-faint)]">{meta}</p>
    </button>
  )
}

function FlowConnector({ label }: { label: string }) {
  return (
    <div className="relative mx-2 flex w-[4.5rem] shrink-0 flex-col items-center justify-center">
      <div className="h-px w-full bg-[color:var(--app-border)]" />
      <span className="absolute rounded-full bg-[var(--app-panel)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[color:var(--app-faint)] ring-1 ring-[color:var(--app-border)]">
        {label}
      </span>
    </div>
  )
}
