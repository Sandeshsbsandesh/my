import { useMemo, useState } from "react"
import { Copy, Trash2, X } from "lucide-react"
import { cn } from "../../../lib/cn"
import {
  SEQUENCE_VARIABLES,
  renderTemplate,
  type SequenceNodeData,
  type SequenceNodeType,
  type SequenceRules,
} from "../../../lib/sequence-graph"

export type SequenceStreamOption = {
  id: string
  name: string
  is_active?: boolean
}

const TITLE_TONE: Partial<Record<SequenceNodeType, string>> = {
  trigger: "text-emerald-600",
  email: "text-sky-600",
  whatsapp: "text-emerald-600",
  wait: "text-amber-600",
  condition: "text-[#7c6cf0]",
  ai_step: "text-[#6b8f1a]",
  approval: "text-[#c47a28]",
  crm_action: "text-sky-700",
  http_request: "text-cyan-600",
  exit: "text-rose-500",
}

type Props = {
  node: { id: string; data: SequenceNodeData } | null
  rules: SequenceRules
  mode: "node" | "rules"
  streams?: SequenceStreamOption[]
  onClose: () => void
  onChangeNode: (id: string, patch: Partial<SequenceNodeData>) => void
  onChangeConfig: (id: string, key: string, value: unknown) => void
  onChangeRules: (patch: Partial<SequenceRules>) => void
  onDuplicate: (id: string) => void
  onDelete: (id: string) => void
}

const field =
  "mt-1.5 w-full rounded-xl border border-[color:var(--app-border)] bg-[var(--app-input)] px-3 py-2.5 text-[13px] text-[var(--app-ink)] outline-none placeholder:text-[color:var(--app-faint)] focus:border-[#f04420]/60"

export function SequenceInspector({
  node,
  rules,
  mode,
  streams = [],
  onClose,
  onChangeNode,
  onChangeConfig,
  onChangeRules,
  onDuplicate,
  onDelete,
}: Props) {
  const [streamTab, setStreamTab] = useState<string>("default")
  const activeStreams = useMemo(
    () => streams.filter((s) => s.is_active !== false),
    [streams],
  )
  const variants =
    node?.data.config.streamVariants && typeof node.data.config.streamVariants === "object"
      ? (node.data.config.streamVariants as Record<string, { subject?: string; body?: string }>)
      : {}
  const draftSubject =
    streamTab !== "default" && variants[streamTab]
      ? String(variants[streamTab].subject ?? node?.data.config.subject ?? "")
      : String(node?.data.config.subject || "")
  const draftBody =
    streamTab !== "default" && variants[streamTab]
      ? String(variants[streamTab].body ?? node?.data.config.body ?? "")
      : String(node?.data.config.body || "")
  const previewVars = {
    name: "Alex",
    org: "Acme Org",
    email: "alex@acme.org",
    last_reply: "",
    stage: "new_lead",
    source: "manual",
    stream: activeStreams.find((s) => s.id === streamTab)?.name || "All streams",
  }

  function patchEmailContent(key: "subject" | "body", value: string) {
    if (!node) return
    if (streamTab === "default") {
      onChangeConfig(node.id, key, value)
      return
    }
    const nextVariants = {
      ...variants,
      [streamTab]: {
        subject: key === "subject" ? value : String(variants[streamTab]?.subject ?? node.data.config.subject ?? ""),
        body: key === "body" ? value : String(variants[streamTab]?.body ?? node.data.config.body ?? ""),
      },
    }
    onChangeConfig(node.id, "streamVariants", nextVariants)
  }

  const typeLabel = node ? node.data.type.replace("_", " ") : ""
  const title =
    mode === "rules"
      ? "Workflow rules"
      : node
        ? `${typeLabel} · ${node.data.label}`
        : "Inspector"
  const titleTone =
    mode === "node" && node ? TITLE_TONE[node.data.type] || "text-[var(--app-ink)]" : "text-[var(--app-ink)]"

  return (
    <aside className="flex h-full min-h-0 w-full flex-col bg-[var(--app-card)]">
      <div className="flex items-start gap-2 border-b border-[color:var(--app-border)] px-4 py-3.5">
        <h3
          className={cn(
            "min-w-0 flex-1 text-[15px] font-semibold capitalize leading-snug tracking-tight",
            titleTone,
          )}
        >
          {title}
        </h3>
        <div className="ml-auto flex shrink-0 items-center gap-0.5">
          {mode === "node" && node ? (
            <>
              <button
                type="button"
                title="Duplicate"
                onClick={() => onDuplicate(node.id)}
                className="grid size-8 place-items-center rounded-lg text-[color:var(--app-muted)] hover:bg-[var(--app-hover)] hover:text-[var(--app-ink)]"
              >
                <Copy className="size-3.5" />
              </button>
              <button
                type="button"
                title="Delete"
                onClick={() => onDelete(node.id)}
                className="grid size-8 place-items-center rounded-lg text-[color:var(--app-muted)] hover:bg-[var(--app-hover)] hover:text-[var(--app-ink)]"
              >
                <Trash2 className="size-3.5" />
              </button>
            </>
          ) : null}
          <button
            type="button"
            title="Close"
            onClick={onClose}
            className="grid size-8 place-items-center rounded-lg text-[color:var(--app-muted)] hover:bg-[var(--app-hover)] hover:text-[var(--app-ink)]"
          >
            <X className="size-4" />
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-auto px-4 py-4">
        {mode === "rules" ? (
          <div className="space-y-3">
            <p className="text-[12px] text-[color:var(--app-muted)]">
              Per-sequence rules override global Settings.
            </p>
            <Toggle
              label="Stop if lead replies"
              checked={rules.stopOnReply}
              onChange={(v) => onChangeRules({ stopOnReply: v })}
            />
            <Toggle
              label="Skip weekends"
              checked={rules.skipWeekends}
              onChange={(v) => onChangeRules({ skipWeekends: v })}
            />
            <label className="block text-[12px] font-medium text-[color:var(--app-muted)]">
              Send window
              <input
                className={field}
                value={rules.sendWindow}
                onChange={(e) => onChangeRules({ sendWindow: e.target.value })}
                placeholder="09:00-18:00"
              />
            </label>
            <label className="block text-[12px] font-medium text-[color:var(--app-muted)]">
              Timezone
              <input className={field} value={rules.timezone} onChange={(e) => onChangeRules({ timezone: e.target.value })} />
            </label>
            <label className="block text-[12px] font-medium text-[color:var(--app-muted)]">
              Max touches per lead
              <input
                type="number"
                min={1}
                className={field}
                value={rules.maxTouches}
                onChange={(e) => onChangeRules({ maxTouches: Number(e.target.value) || 1 })}
              />
            </label>
            <label className="block text-[12px] font-medium text-[color:var(--app-muted)]">
              Recycle after N days of silence
              <input
                type="number"
                min={0}
                className={field}
                value={rules.recycleAfterDays}
                onChange={(e) => onChangeRules({ recycleAfterDays: Number(e.target.value) || 0 })}
              />
            </label>
            <label className="block text-[12px] font-medium text-[color:var(--app-muted)]">
              Approval mode
              <select
                className={field}
                value={rules.approvalMode}
                onChange={(e) => onChangeRules({ approvalMode: e.target.value as SequenceRules["approvalMode"] })}
              >
                <option value="always">Always ask</option>
                <option value="first_n">Ask for first touches</option>
                <option value="auto">Full auto</option>
              </select>
            </label>
            <label className="block text-[12px] font-medium text-[color:var(--app-muted)]">
              Entry criteria
              <input
                className={field}
                value={rules.entryCriteria}
                onChange={(e) => onChangeRules({ entryCriteria: e.target.value })}
                placeholder="Only leads tagged NGO"
              />
            </label>
            <label className="block text-[12px] font-medium text-[color:var(--app-muted)]">
              Exit criteria
              <input
                className={field}
                value={rules.exitCriteria}
                onChange={(e) => onChangeRules({ exitCriteria: e.target.value })}
              />
            </label>
          </div>
        ) : !node ? (
          <p className="py-8 text-center text-[12px] text-[color:var(--app-muted)]">
            Select a node on the canvas to configure it.
          </p>
        ) : (
          <div className="space-y-4">
            {node.data.type !== "email" && node.data.type !== "whatsapp" ? (
              <label className="block text-[12px] font-medium text-[color:var(--app-muted)]">
                Label
                <input
                  className={field}
                  value={node.data.label}
                  onChange={(e) => onChangeNode(node.id, { label: e.target.value })}
                />
              </label>
            ) : null}

            <ConfigFields
              type={node.data.type}
              config={node.data.config}
              onChange={(k, v) => onChangeConfig(node.id, k, v)}
              onLabelChange={(label) => onChangeNode(node.id, { label })}
              label={node.data.label}
              streams={activeStreams}
              streamTab={streamTab}
              onStreamTabChange={setStreamTab}
              emailSubject={draftSubject}
              emailBody={draftBody}
              onEmailSubjectChange={(v) => patchEmailContent("subject", v)}
              onEmailBodyChange={(v) => patchEmailContent("body", v)}
            />

            {(node.data.type === "email" || node.data.type === "whatsapp" || node.data.type === "ai_step") && (
              <div className="rounded-2xl border border-[color:var(--app-border)] bg-[var(--app-input)] p-3">
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--app-faint)]">
                  Preview{streamTab !== "default" ? ` · ${previewVars.stream}` : " · default"}
                </p>
                {draftSubject ? (
                  <p className="mt-2 text-[13px] font-medium">{renderTemplate(draftSubject, previewVars)}</p>
                ) : null}
                <pre className="mt-2 whitespace-pre-wrap font-sans text-[12px] leading-relaxed text-[color:var(--app-muted)]">
                  {renderTemplate(draftBody || String(node.data.config.prompt || ""), previewVars)}
                </pre>
                <div className="mt-3 flex flex-wrap gap-1">
                  {[...SEQUENCE_VARIABLES, "{{stream}}"].map((v) => (
                    <button
                      key={v}
                      type="button"
                      className="rounded-full bg-[var(--app-soft-2)] px-2 py-0.5 text-[10px] text-[color:var(--app-muted)] hover:text-[var(--app-ink)]"
                      onClick={() =>
                        patchEmailContent(
                          "body",
                          `${draftBody || String(node.data.config.prompt || "")}${v}`,
                        )
                      }
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  )
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center justify-between gap-3 py-1 text-[13px] text-[var(--app-ink)]">
      <span>{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
          checked ? "bg-emerald-500" : "bg-[var(--app-soft-2)]"
        }`}
      >
        <span
          className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-transform ${
            checked ? "left-[1.35rem]" : "left-0.5"
          }`}
        />
      </button>
    </label>
  )
}

function ConfigFields({
  type,
  config,
  onChange,
  onLabelChange,
  label,
  streams = [],
  streamTab = "default",
  onStreamTabChange,
  emailSubject,
  emailBody,
  onEmailSubjectChange,
  onEmailBodyChange,
}: {
  type: SequenceNodeType
  config: Record<string, unknown>
  onChange: (key: string, value: unknown) => void
  onLabelChange: (label: string) => void
  label: string
  streams?: SequenceStreamOption[]
  streamTab?: string
  onStreamTabChange?: (id: string) => void
  emailSubject?: string
  emailBody?: string
  onEmailSubjectChange?: (value: string) => void
  onEmailBodyChange?: (value: string) => void
}) {
  if (type === "trigger") {
    return (
      <label className="block text-[12px] font-medium text-[color:var(--app-muted)]">
        Event
        <select className={field} value={String(config.event || "lead.created")} onChange={(e) => onChange("event", e.target.value)}>
          <option value="lead.created">Lead created</option>
          <option value="tag.added">Tag added</option>
          <option value="form.import">Form / CSV import</option>
          <option value="webhook">Webhook received</option>
          <option value="manual">Manual enroll</option>
          <option value="stage.changed">Stage changed</option>
        </select>
      </label>
    )
  }
  if (type === "wait") {
    return (
      <>
        <label className="block text-[12px] font-medium text-[color:var(--app-muted)]">
          Wait days
          <input
            type="number"
            min={0}
            className={field}
            value={Number(config.days || 0)}
            onChange={(e) => onChange("days", Number(e.target.value))}
          />
        </label>
        <Toggle
          label="Business hours only"
          checked={Boolean(config.businessHoursOnly)}
          onChange={(v) => onChange("businessHoursOnly", v)}
        />
      </>
    )
  }
  if (type === "email") {
    const subjectValue = emailSubject != null ? emailSubject : String(config.subject || "")
    const bodyValue = emailBody != null ? emailBody : String(config.body || "")
    const variants =
      config.streamVariants && typeof config.streamVariants === "object"
        ? (config.streamVariants as Record<string, unknown>)
        : {}
    return (
      <>
        <label className="block text-[12px] font-medium text-[color:var(--app-muted)]">
          Title
          <input className={field} value={label} onChange={(e) => onLabelChange(e.target.value)} />
        </label>
        <div>
          <p className="text-[12px] font-medium text-[color:var(--app-muted)]">Stream content</p>
          <p className="mt-0.5 text-[11px] text-[color:var(--app-faint)]">
            Default applies to All streams. Override copy per workspace stream when the pitch changes.
          </p>
          <div className="mt-2 flex flex-wrap gap-1">
            <button
              type="button"
              onClick={() => onStreamTabChange?.("default")}
              className={cn(
                "h-7 rounded-lg px-2.5 text-[11px] font-medium",
                streamTab === "default"
                  ? "bg-[#f04420] text-white"
                  : "border border-[color:var(--app-border)] bg-[var(--app-soft)]",
              )}
            >
              Default
            </button>
            {streams.map((stream) => (
              <button
                key={stream.id}
                type="button"
                onClick={() => onStreamTabChange?.(stream.id)}
                title={stream.name}
                className={cn(
                  "h-7 max-w-[9rem] truncate rounded-lg px-2.5 text-[11px] font-medium",
                  streamTab === stream.id
                    ? "bg-[#f04420] text-white"
                    : "border border-[color:var(--app-border)] bg-[var(--app-soft)]",
                  variants[stream.id] ? "ring-1 ring-emerald-500/40" : "",
                )}
              >
                {stream.name}
              </button>
            ))}
          </div>
          {!streams.length ? (
            <p className="mt-2 text-[11px] text-[color:var(--app-muted)]">
              No streams yet — add them under Desk → Streams to write stream-specific emails.
            </p>
          ) : null}
        </div>
        <label className="block text-[12px] font-medium text-[color:var(--app-muted)]">
          Subject{streamTab !== "default" ? " (stream)" : ""}
          <input
            className={field}
            value={subjectValue}
            onChange={(e) =>
              onEmailSubjectChange ? onEmailSubjectChange(e.target.value) : onChange("subject", e.target.value)
            }
            placeholder={streamTab === "default" ? "Default subject" : "Stream-specific subject"}
          />
        </label>
        <label className="block text-[12px] font-medium text-[color:var(--app-muted)]">
          Draft{streamTab !== "default" ? " (stream)" : ""}
          <textarea
            rows={7}
            className={field}
            value={bodyValue}
            onChange={(e) =>
              onEmailBodyChange ? onEmailBodyChange(e.target.value) : onChange("body", e.target.value)
            }
            placeholder="Use {{stream}} for the stream name"
          />
        </label>
        <Toggle label="Needs approval" checked={Boolean(config.approval)} onChange={(v) => onChange("approval", v)} />
      </>
    )
  }
  if (type === "whatsapp") {
    return (
      <>
        <label className="block text-[12px] font-medium text-[color:var(--app-muted)]">
          Template
          <input className={field} value={String(config.template || "")} onChange={(e) => onChange("template", e.target.value)} />
        </label>
        <label className="block text-[12px] font-medium text-[color:var(--app-muted)]">
          Draft
          <textarea rows={4} className={field} value={String(config.body || "")} onChange={(e) => onChange("body", e.target.value)} />
        </label>
      </>
    )
  }
  if (type === "condition") {
    return (
      <label className="block text-[12px] font-medium text-[color:var(--app-muted)]">
        If
        <select className={field} value={String(config.if || "lead.replied")} onChange={(e) => onChange("if", e.target.value)}>
          <option value="lead.replied">Lead replied</option>
          <option value="email.opened">Email opened</option>
          <option value="email.clicked">Email clicked</option>
          <option value="score.gt">Lead score &gt; X</option>
          <option value="field.equals">Field equals value</option>
        </select>
      </label>
    )
  }
  if (type === "ai_step") {
    return (
      <>
        <label className="block text-[12px] font-medium text-[color:var(--app-muted)]">
          Action
          <select className={field} value={String(config.action || "draft_message")} onChange={(e) => onChange("action", e.target.value)}>
            <option value="draft_message">Draft message</option>
            <option value="classify_reply">Classify reply</option>
            <option value="summarize_lead">Summarize lead</option>
          </select>
        </label>
        <label className="block text-[12px] font-medium text-[color:var(--app-muted)]">
          Prompt
          <textarea rows={4} className={field} value={String(config.prompt || "")} onChange={(e) => onChange("prompt", e.target.value)} />
        </label>
      </>
    )
  }
  if (type === "http_request") {
    return (
      <>
        <label className="block text-[12px] font-medium text-[color:var(--app-muted)]">
          Method
          <select className={field} value={String(config.method || "POST")} onChange={(e) => onChange("method", e.target.value)}>
            <option>POST</option>
            <option>GET</option>
            <option>PUT</option>
          </select>
        </label>
        <label className="block text-[12px] font-medium text-[color:var(--app-muted)]">
          URL
          <input className={field} value={String(config.url || "")} onChange={(e) => onChange("url", e.target.value)} />
        </label>
      </>
    )
  }
  if (type === "crm_action") {
    return (
      <>
        <label className="block text-[12px] font-medium text-[color:var(--app-muted)]">
          Action
          <select className={field} value={String(config.action || "add_tag")} onChange={(e) => onChange("action", e.target.value)}>
            <option value="add_tag">Add tag</option>
            <option value="update_field">Update field</option>
            <option value="change_stage">Change pipeline stage</option>
            <option value="create_task">Create task</option>
          </select>
        </label>
        <label className="block text-[12px] font-medium text-[color:var(--app-muted)]">
          Value
          <input className={field} value={String(config.value || "")} onChange={(e) => onChange("value", e.target.value)} />
        </label>
      </>
    )
  }
  if (type === "exit") {
    return (
      <label className="block text-[12px] font-medium text-[color:var(--app-muted)]">
        Outcome
        <select className={field} value={String(config.outcome || "handoff")} onChange={(e) => onChange("outcome", e.target.value)}>
          <option value="handoff">Handoff to human</option>
          <option value="recycle">Move to recycle pool</option>
          <option value="lost">Mark lost</option>
        </select>
      </label>
    )
  }
  return (
    <label className="block text-[12px] font-medium text-[color:var(--app-muted)]">
      Note
      <input className={field} value={String(config.note || "")} onChange={(e) => onChange("note", e.target.value)} />
    </label>
  )
}
