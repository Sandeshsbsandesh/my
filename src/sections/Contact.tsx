import { ArrowRight, Mail, MessageCircle, Phone } from "lucide-react"
import { Button } from "../components/Button"
import { MaskHeading, Reveal } from "../components/motion"
import { phoneDisplay, phoneHref, site, whatsappHref } from "../data/site"

/** Final call to action — merges the old Contact + Closing blocks. */
export function Contact() {
  const whatsapp = whatsappHref()
  const channels = [
    whatsapp ? { icon: MessageCircle, label: "WhatsApp", value: "Fastest reply", href: whatsapp } : null,
    { icon: Mail, label: "Email", value: site.email, href: `mailto:${site.email}` },
    site.phone ? { icon: Phone, label: "Phone", value: phoneDisplay(), href: phoneHref() } : null,
  ].filter((c): c is { icon: typeof Mail; label: string; value: string; href: string } => c !== null)

  return (
    <section id="contact" className="relative scroll-mt-20 overflow-hidden bg-night text-paper">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_15%_0%,rgba(226,61,18,0.22),transparent_45%),radial-gradient(ellipse_at_90%_100%,rgba(61,101,245,0.18),transparent_45%)]"
      />
      <div className="wrap relative grid gap-10 py-16 sm:py-20 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:items-end">
        <Reveal>
          <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-paper/55">
            <span className="size-1.5 rounded-full bg-accent" aria-hidden />
            Start here
          </p>
          <MaskHeading className="mt-3 max-w-[14ch] font-serif text-[clamp(2.4rem,5.4vw,4.4rem)] leading-[0.95] tracking-[-0.035em]">
            Tell us what you want to <span className="italic text-accent">build.</span>
          </MaskHeading>
          <p className="mt-5 max-w-md text-paper/65">
            A website, the AI Sales Agent, or both. Send your details and get a preview link in 24 hours.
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
        </Reveal>

        <Reveal delay={0.08}>
          <ul className="divide-y divide-paper/10 overflow-hidden rounded-2xl border border-paper/12 bg-paper/[0.04]">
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
      </div>
    </section>
  )
}
