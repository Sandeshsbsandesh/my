import { useState, type FormEvent } from "react"
import { Link } from "react-router-dom"
import { ArrowRight, Check, LoaderCircle } from "lucide-react"
import { FaqSeoSection } from "../components/FaqSeoSection"
import { Seo } from "../components/Seo"
import { absoluteUrl } from "../data/seo"
import {
  breadcrumbJsonLd,
  customSoftwareFaqs,
  customSoftwarePageSeo,
  faqJsonLd,
  serviceJsonLd,
} from "../data/seoGrowth"
import { cn } from "../lib/cn"

const SOFTWARE_TYPES = [
  "CRM / sales desk",
  "ERP / operations",
  "Booking / scheduling",
  "Inventory / warehouse",
  "HR / payroll",
  "Billing / invoicing",
  "Marketplace / portal",
  "Internal tools / dashboard",
  "Mobile app backend",
  "Other custom software",
]

const FIELDS = [
  "Retail / e‑commerce",
  "Healthcare / clinics",
  "Education / schools",
  "Real estate",
  "Hospitality / hotels",
  "Manufacturing",
  "Logistics",
  "Finance / CA / CS",
  "NGO / trust",
  "Agency / services",
  "Other",
]

const fieldClass =
  "mt-1.5 w-full rounded-xl border border-ink/12 bg-white px-3.5 py-2.5 text-sm text-ink outline-none placeholder:text-ink/35 focus:border-[#F04420]/55"

function quoteApiUrl() {
  return new URL("/api/software-quote", `${window.location.origin}${import.meta.env.BASE_URL}`).toString()
}

function jsonLd() {
  return [
    {
      ...serviceJsonLd({
        name: "Zebriyo Custom Software Development",
        path: customSoftwarePageSeo.path,
        description: customSoftwarePageSeo.description,
        serviceType: "Custom software development / bespoke business applications",
      }),
      hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: "Custom Software Services",
        itemListElement: [
          "Custom CRM development",
          "ERP & operations software",
          "Booking & scheduling systems",
          "Portals & marketplaces",
          "Internal tools & dashboards",
          "API integrations (WhatsApp, Razorpay, Tally)",
          "SaaS MVP development",
        ].map((name, index) => ({
          "@type": "Offer",
          position: index + 1,
          itemOffered: {
            "@type": "Service",
            name,
          },
        })),
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "ProfessionalService",
      name: "Zebriyo Custom Software",
      description: customSoftwarePageSeo.description,
      url: absoluteUrl(customSoftwarePageSeo.path),
      address: {
        "@type": "PostalAddress",
        addressLocality: "Bengaluru",
        addressRegion: "Karnataka",
        addressCountry: "IN",
      },
      areaServed: ["Bengaluru", "Bangalore", "Karnataka", "India"],
      knowsAbout: customSoftwarePageSeo.keywords.slice(0, 18),
    },
    breadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Custom Software", path: customSoftwarePageSeo.path },
    ]),
    faqJsonLd(customSoftwareFaqs),
  ]
}

export function CustomSoftwarePage() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    company: "",
    softwareType: SOFTWARE_TYPES[0],
    fieldRelated: FIELDS[0],
    integrations: "",
    requirements: "",
    website: "",
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [sent, setSent] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError("")
    try {
      const response = await fetch(quoteApiUrl(), {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...form,
          source: "custom_software_page",
        }),
      })
      const payload = (await response.json().catch(() => null)) as { ok?: boolean; error?: string } | null
      if (!response.ok || !payload?.ok) {
        throw new Error(payload?.error || "Could not send your quote request.")
      }
      setSent(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send. Try again.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Seo
        title={customSoftwarePageSeo.title}
        description={customSoftwarePageSeo.description}
        path={customSoftwarePageSeo.path}
        keywords={[...customSoftwarePageSeo.keywords]}
        jsonLd={jsonLd()}
      />
      <section className="relative overflow-hidden bg-[#f3f0e8]">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_85%_0%,rgba(240,68,32,0.12),transparent_42%),radial-gradient(ellipse_at_10%_90%,rgba(16,19,27,0.05),transparent_40%)]"
        />
        <div className="wrap relative grid gap-10 py-14 sm:py-16 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:items-start lg:gap-12 lg:py-20">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink/45">
              Custom software development · Bangalore / India
            </p>
            <h1 className="mt-3 max-w-[16ch] font-serif text-[clamp(2.4rem,5vw,4rem)] font-medium leading-[0.98] tracking-[-0.03em] text-ink">
              Bring your own <span className="italic text-[#F04420]">software.</span>
            </h1>
            <p className="mt-5 max-w-md text-base leading-relaxed text-ink-soft">{customSoftwarePageSeo.intro}</p>
            <ul className="mt-8 space-y-2 text-sm text-ink-soft">
              {[
                "Custom CRM, ERP, booking, portals & dashboards",
                "WhatsApp, Razorpay, Tally & API integrations",
                "Built for startups, SMBs, NGOs & field teams in India",
                "Clear software development quote from your brief",
              ].map((line) => (
                <li key={line} className="flex gap-2">
                  <Check className="mt-0.5 size-4 shrink-0 text-[#2f9e6b]" aria-hidden />
                  {line}
                </li>
              ))}
            </ul>
            <p className="mt-8 text-[13px] text-ink/50">
              Prefer a website or AI follow-ups first?{" "}
              <Link to="/start" className="font-medium text-[#F04420] underline-offset-2 hover:underline">
                Free preview
              </Link>{" "}
              ·{" "}
              <Link to="/ai-sales-agent" className="font-medium text-[#F04420] underline-offset-2 hover:underline">
                AI Sales Agent
              </Link>{" "}
              ·{" "}
              <Link to="/digital-marketing" className="font-medium text-[#F04420] underline-offset-2 hover:underline">
                Digital marketing
              </Link>
            </p>
          </div>

          <div id="quote" className="rounded-2xl border border-ink/10 bg-white/80 p-5 shadow-[0_24px_60px_-40px_rgba(16,19,27,0.45)] sm:p-7">
            <h2 className="text-base font-semibold text-ink">Get a software development quote</h2>
            <p className="mt-1 text-[12px] text-ink/50">Saved to our database and emailed to the Zebriyo team in Bengaluru.</p>

            {sent ? (
              <div className="mt-6 rounded-xl border border-[#2f9e6b]/35 bg-[#d8f0e4] px-4 py-5">
                <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <Check className="size-4 text-[#2f9e6b]" aria-hidden />
                  Quote request received
                </p>
                <p className="mt-2 text-[13px] text-ink/70">
                  Thanks — we&apos;ll review your requirements and reply with next steps within a day.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSent(false)
                    setForm({
                      name: "",
                      email: "",
                      phone: "",
                      company: "",
                      softwareType: SOFTWARE_TYPES[0],
                      fieldRelated: FIELDS[0],
                      integrations: "",
                      requirements: "",
                      website: "",
                    })
                  }}
                  className="mt-4 text-[12px] font-medium text-[#F04420] underline-offset-2 hover:underline"
                >
                  Submit another
                </button>
              </div>
            ) : (
              <form noValidate onSubmit={onSubmit} className="mt-5 grid gap-3 sm:grid-cols-2">
                <label className="block text-[11px] font-medium uppercase tracking-[0.12em] text-ink/45 sm:col-span-2">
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
                <label className="block text-[11px] font-medium uppercase tracking-[0.12em] text-ink/45">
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
                <label className="block text-[11px] font-medium uppercase tracking-[0.12em] text-ink/45">
                  Phone / WhatsApp
                  <input
                    value={form.phone}
                    onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                    className={fieldClass}
                    autoComplete="tel"
                    placeholder="Contact number"
                  />
                </label>
                <label className="block text-[11px] font-medium uppercase tracking-[0.12em] text-ink/45 sm:col-span-2">
                  Company
                  <input
                    value={form.company}
                    onChange={(e) => setForm((f) => ({ ...f, company: e.target.value }))}
                    className={fieldClass}
                    autoComplete="organization"
                    placeholder="Optional"
                  />
                </label>
                <label className="block text-[11px] font-medium uppercase tracking-[0.12em] text-ink/45">
                  Type of software
                  <select
                    value={form.softwareType}
                    onChange={(e) => setForm((f) => ({ ...f, softwareType: e.target.value }))}
                    className={cn(fieldClass, "appearance-none")}
                  >
                    {SOFTWARE_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-[11px] font-medium uppercase tracking-[0.12em] text-ink/45">
                  Field / industry
                  <select
                    value={form.fieldRelated}
                    onChange={(e) => setForm((f) => ({ ...f, fieldRelated: e.target.value }))}
                    className={cn(fieldClass, "appearance-none")}
                  >
                    {FIELDS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-[11px] font-medium uppercase tracking-[0.12em] text-ink/45 sm:col-span-2">
                  Integrations required
                  <textarea
                    rows={2}
                    value={form.integrations}
                    onChange={(e) => setForm((f) => ({ ...f, integrations: e.target.value }))}
                    className={cn(fieldClass, "resize-y")}
                    placeholder="e.g. WhatsApp, Razorpay, Tally, Google Calendar, Meta Lead Ads…"
                  />
                </label>
                <label className="block text-[11px] font-medium uppercase tracking-[0.12em] text-ink/45 sm:col-span-2">
                  Requirements
                  <textarea
                    required
                    rows={5}
                    value={form.requirements}
                    onChange={(e) => setForm((f) => ({ ...f, requirements: e.target.value }))}
                    className={cn(fieldClass, "resize-y")}
                    placeholder="What should the software do? Who uses it? Any must-have workflows or deadlines?"
                  />
                </label>
                <input
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden
                  value={form.website}
                  onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))}
                  className="absolute left-[-9999px] h-0 w-0 opacity-0"
                />
                {error ? <p className="text-sm text-[#c2410c] sm:col-span-2">{error}</p> : null}
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#F04420] px-4 text-[13px] font-semibold text-white transition hover:brightness-110 disabled:opacity-60 sm:col-span-2"
                >
                  {busy ? (
                    <>
                      <LoaderCircle className="size-4 animate-spin" aria-hidden />
                      Sending…
                    </>
                  ) : (
                    <>
                      Get a quote
                      <ArrowRight className="size-4" aria-hidden />
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      <section className="border-b border-line bg-paper" aria-label="Custom software for Indian industries">
        <div className="wrap py-14 sm:py-16">
          <h2 className="max-w-[22ch] font-serif text-[clamp(1.75rem,3.5vw,2.5rem)] leading-[1.02] tracking-[-0.03em] text-ink">
            {customSoftwarePageSeo.h1}
          </h2>
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-ink-soft">
            From Bengaluru and Bangalore across India — hire software developers who ship field-specific systems:
            healthcare desks, real estate CRMs, school portals, hotel booking, logistics workflows, NGO tools, and
            SaaS MVPs with payment and messaging integrations baked in.
          </p>
          <ul className="mt-8 grid gap-2 text-sm text-ink-soft sm:grid-cols-2">
            <li>Custom CRM & sales desk development India</li>
            <li>ERP, inventory, HR & billing software</li>
            <li>Booking, portals & internal dashboards</li>
            <li>WhatsApp API, Razorpay & Tally integrations</li>
            <li>MVP & SaaS product development India</li>
            <li>Custom software for startups, SMBs & NGOs</li>
          </ul>
        </div>
      </section>

      <FaqSeoSection
        tone="foam"
        title="Custom software FAQ — Bangalore, CRM, ERP & integrations"
        faqs={customSoftwareFaqs}
      />
    </>
  )
}
