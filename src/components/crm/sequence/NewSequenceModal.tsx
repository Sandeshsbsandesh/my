import { useState, type FormEvent } from "react"
import { cn } from "../../../lib/cn"

export type NewSequenceMode = "blank" | "template" | "ai"

type TemplateOption = { key: string; name: string; description?: string; stepCount?: number }

type Props = {
  open: boolean
  templates: TemplateOption[]
  onClose: () => void
  onCreate: (payload: { mode: NewSequenceMode; name: string; templateKey?: string; prompt?: string }) => void
}

export function NewSequenceModal({ open, templates, onClose, onCreate }: Props) {
  const [mode, setMode] = useState<NewSequenceMode>("blank")
  const [name, setName] = useState("")
  const [templateKey, setTemplateKey] = useState(templates[0]?.key || "")
  const [prompt, setPrompt] = useState("")

  if (!open) return null

  function submit(e: FormEvent) {
    e.preventDefault()
    const cleaned = name.trim() || (mode === "ai" ? "AI generated sequence" : mode === "template" ? "From template" : "New sequence")
    onCreate({ mode, name: cleaned, templateKey: mode === "template" ? templateKey : undefined, prompt: mode === "ai" ? prompt : undefined })
    setName("")
    setPrompt("")
    setMode("blank")
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm">
      <form
        onSubmit={submit}
        className="w-full max-w-lg rounded-[1.25rem] border border-[color:var(--app-border)] bg-[var(--app-card)] p-5 text-[var(--app-ink)] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold">New sequence</h2>
            <p className="mt-1 text-[12px] text-[color:var(--app-muted)]">Blank canvas, template, or generate with AI.</p>
          </div>
          <button type="button" onClick={onClose} className="text-[12px] text-[color:var(--app-muted)]">
            Close
          </button>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2">
          {(
            [
              ["blank", "Blank"],
              ["template", "Template"],
              ["ai", "Generate with AI"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setMode(id)}
              className={cn(
                "rounded-xl border px-2 py-2.5 text-[12px] font-medium",
                mode === id ? "border-[#f04420]/50 bg-[#f04420]/10 text-[var(--app-ink)]" : "border-[color:var(--app-border)] text-[color:var(--app-muted)]",
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <label className="mt-4 block text-[12px] text-[color:var(--app-muted)]">
          Name
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[color:var(--app-border)] bg-[var(--app-input)] px-3 py-2.5 text-sm outline-none focus:border-[#f04420]/60"
            placeholder="B2B cold outreach"
          />
        </label>

        {mode === "template" ? (
          <label className="mt-3 block text-[12px] text-[color:var(--app-muted)]">
            Template
            <select
              value={templateKey}
              onChange={(e) => setTemplateKey(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[color:var(--app-border)] bg-[var(--app-input)] px-3 py-2.5 text-sm outline-none"
            >
              {templates.map((t) => (
                <option key={t.key} value={t.key}>
                  {t.name} {t.stepCount ? `(${t.stepCount} steps)` : ""}
                </option>
              ))}
            </select>
          </label>
        ) : null}

        {mode === "ai" ? (
          <label className="mt-3 block text-[12px] text-[color:var(--app-muted)]">
            Describe the sequence
            <textarea
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[color:var(--app-border)] bg-[var(--app-input)] px-3 py-2.5 text-sm outline-none"
              placeholder="5-step follow-up for gym owners after a demo, WhatsApp + email"
            />
          </label>
        ) : null}

        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-xl border border-[color:var(--app-border)] px-3 text-[12px] text-[color:var(--app-muted)]"
          >
            Cancel
          </button>
          <button type="submit" className="h-9 rounded-xl bg-[#f04420] px-3.5 text-[12px] font-medium text-white">
            Create
          </button>
        </div>
      </form>
    </div>
  )
}
