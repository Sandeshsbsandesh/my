import { useState, type FormEvent } from "react"
import { ArrowRight, Check, LoaderCircle, Mail, MessageCircle, Phone } from "lucide-react"
import { Button } from "../components/Button"
import { MaskHeading, Reveal } from "../components/motion"
import { phoneDisplay, phoneHref, site, whatsappHref } from "../data/site"
import { cn } from "../lib/cn"

const INTERESTS = [
  { value: "website", label: "Website / preview" },
  { value: "ai-sales-agent", label: "AI Sales Agent" },
  { value: "custom-software", label: "Custom Software" },
  { value: "digital-marketing", label: "Digital Marketing" },
  { value: "both", label: "Website + AI Sales Agent" },
  { value: "creators", label: "Creators workspace" },
  { value: "general", label: "Something else" },
]

function contactApiUrl() {
  return new URL("/api/contact", `${window.location.origin}${import.meta.env.BASE_URL}`).toString()
}

const fieldClass =
  "mt-1.5 w-full rounded-xl border border-paper/15 bg-paper/[0.06] px-3.5 py-2.5 text-sm text-paper outline-none placeholder:text-paper/35 focus:border-accent/60"

/** Final call to action — form saves to Neon and emails the team. */
export function Contact() {
  const whatsapp = whatsappHref()
  const channels = [
    whatsapp ? { icon: MessageCircle, label: "WhatsApp", value: "Fastest reply", href: whatsapp } : null,
    { icon: Mail, label: "Email", value: site.email, href: `mailto:${site.email}` },
    site.phone ? { icon: Phone, label: "Phone", value: phoneDisplay(), href: phoneHref() } : null,
  ].filter((c): c is { icon: typeof Mail; label: string; value: string; href: string } => c !== null)

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    interest: "website",
    message: "",
    company: "",
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [sent, setSent] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError("")
    try {
      const response = await fetch(contactApiUrl(), {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          phone: form.phone,
          interest: form.interest,
          message: form.message,
          company: form.company,
          source: "website_contact",
        }),
      })
      const payload = (await response.json().catch(() => null)) as { ok?: boolean; error?: string } | null
      if (!response.ok || !payload?.ok) {
        throw new Error(payload?.error || "Could not send your message.")
      }
      setSent(true)
      setForm({ name: "", email: "", phone: "", interest: "website", message: "", company: "" })
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send. Try again.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <section id="contact" className="relative scroll-mt-20 overflow-hidden bg-night text-paper">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_15%_0%,rgba(226,61,18,0.22),transparent_45%),radial-gradient(ellipse_at_90%_100%,rgba(61,101,245,0.18),transparent_45%)]"
      />
      <div className="wrap relative grid gap-10 py-16 sm:py-20 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-start">
        <Reveal>
          <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-paper/55">
            <span className="size-1.5 rounded-full bg-accent" aria-hidden />
            Start here
          </p>
          <MaskHeading className="mt-3 max-w-[14ch] font-serif text-[clamp(2.4rem,5.4vw,4.4rem)] leading-[0.95] tracking-[-0.035em]">
            Tell us what you want to <span className="italic text-accent">build.</span>
          </MaskHeading>
          <p className="mt-5 max-w-md text-paper/65">
            A website, the AI Sales Agent, or both. Send your details — we store the enquiry and email the team straight away.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button href="/start" variant="light" jelly className="w-full sm:w-auto">
              Get my free preview
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
            <Button href="/ai-sales-agent" variant="night" pill className="w-full sm:w-auto">
              See the AI Sales Agent
            </Button>
          </div>

          <ul className="mt-10 divide-y divide-paper/10 overflow-hidden rounded-2xl border border-paper/12 bg-paper/[0.04]">
            {channels.map((c) => (
              <li key={c.label}>
                <a
                  href={c.href}
                  target={c.href.startsWith("http") ? "_blank" : undefined}
                  rel={c.href.startsWith("http") ? "noreferrer" : undefined}
                  className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-paper/[0.05]"
                >
                  <span className="grid size-10 place-items-center rounded-xl bg-paper/[0.08]">
                    <c.icon className="size-[18px]" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[11px] uppercase tracking-[0.18em] text-paper/45">{c.label}</span>
                    <span className="block truncate text-sm text-paper">{c.value}</span>
                  </span>
                  <ArrowRight className="size-4 text-paper/40 transition-transform group-hover:translate-x-0.5 group-hover:text-paper" />
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-paper/40">We reply by email or WhatsApp. Calls only when you ask.</p>
        </Reveal>

        <Reveal delay={0.08}>
          <div className="rounded-2xl border border-paper/12 bg-paper/[0.05] p-5 sm:p-6">
            <h2 className="text-base font-semibold text-paper">Send a message</h2>
            <p className="mt-1 text-[12px] text-paper/55">Saved to our database and emailed to the team.</p>

            {sent ? (
              <div className="mt-6 rounded-xl border border-[#2f9e6b]/40 bg-[#2f9e6b]/15 px-4 py-5">
                <p className="flex items-center gap-2 text-sm font-semibold text-paper">
                  <Check className="size-4 text-[#7ddea8]" aria-hidden />
                  Message received
                </p>
                <p className="mt-2 text-[13px] text-paper/70">
                  Thanks — we&apos;ll get back within a day. Prefer WhatsApp? Use the link on the left.
                </p>
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="mt-4 text-[12px] font-medium text-accent underline-offset-2 hover:underline"
                >
                  Send another
                </button>
              </div>
            ) : (
              <form noValidate onSubmit={onSubmit} className="mt-5 space-y-3">
                <label className="block text-[11px] uppercase tracking-[0.14em] text-paper/45">
                  Name
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    className={fieldClass}
                    autoComplete="name"
                    placeholder="Your name"
                  />
                </label>
                <label className="block text-[11px] uppercase tracking-[0.14em] text-paper/45">
                  Email
                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                    className={fieldClass}
                    autoComplete="email"
                    placeholder="you@company.com"
                  />
                </label>
                <label className="block text-[11px] uppercase tracking-[0.14em] text-paper/45">
                  Phone / WhatsApp
                  <input
                    value={form.phone}
                    onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                    className={fieldClass}
                    autoComplete="tel"
                    placeholder="Optional"
                  />
                </label>
                <label className="block text-[11px] uppercase tracking-[0.14em] text-paper/45">
                  Interest
                  <select
                    value={form.interest}
                    onChange={(e) => setForm((f) => ({ ...f, interest: e.target.value }))}
                    className={cn(fieldClass, "appearance-none")}
                  >
                    {INTERESTS.map((opt) => (
                      <option key={opt.value} value={opt.value} className="bg-night text-paper">
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-[11px] uppercase tracking-[0.14em] text-paper/45">
                  Message
                  <textarea
                    required
                    rows={4}
                    value={form.message}
                    onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
                    className={cn(fieldClass, "resize-y")}
                    placeholder="What do you want to build?"
                  />
                </label>
                {/* honeypot */}
                <input
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden
                  value={form.company}
                  onChange={(e) => setForm((f) => ({ ...f, company: e.target.value }))}
                  className="absolute left-[-9999px] h-0 w-0 opacity-0"
                />
                {error ? <p className="text-sm text-[#ff9d8a]">{error}</p> : null}
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 text-[13px] font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
                >
                  {busy ? (
                    <>
                      <LoaderCircle className="size-4 animate-spin" aria-hidden />
                      Sending…
                    </>
                  ) : (
                    <>
                      Send message
                      <ArrowRight className="size-4" aria-hidden />
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </Reveal>
      </div>
    </section>
  )
}
