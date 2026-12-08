import { Link } from "react-router-dom"
import { ArrowRight, ArrowUpRight } from "lucide-react"
import { Button } from "../components/Button"
import { CinematicAgentHero } from "../components/CinematicAgentHero"
import { FaqSeoSection } from "../components/FaqSeoSection"
import { IntegrationFlowVideo } from "../components/IntegrationFlowVideo"
import { MaskHeading, Reveal } from "../components/motion"
import { SectionLabel } from "../components/SectionLabel"
import { Seo } from "../components/Seo"
import { absoluteUrl } from "../data/seo"
import {
  aiSalesFaqs,
  aiSalesPageSeo,
  breadcrumbJsonLd,
  faqJsonLd,
  serviceJsonLd,
} from "../data/seoGrowth"
import { salesAgentStory as story } from "../data/salesAgentStory"
import { formatRupees, salesAgentPricing, site } from "../data/site"

function jsonLd() {
  const url = absoluteUrl(aiSalesPageSeo.path)
  return [
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: "Zebriyo AI Sales Agent",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      url,
      description: aiSalesPageSeo.description,
      keywords: aiSalesPageSeo.keywords.join(", "),
      provider: {
        "@type": "Organization",
        name: site.name,
        url: absoluteUrl("/"),
      },
      offers: {
        "@type": "Offer",
        availability: "https://schema.org/InStock",
        priceCurrency: "INR",
        url: absoluteUrl("/crm"),
      },
      featureList: [
        "WhatsApp follow-up automation",
        "Email drip sequences",
        "AI lead nurturing",
        "Lead reactivation",
        "Human approval before send",
        "Meta Lead Ads sync",
      ],
      areaServed: "IN",
    },
    serviceJsonLd({
      name: "Zebriyo AI Sales Agent",
      path: aiSalesPageSeo.path,
      description: aiSalesPageSeo.description,
      serviceType: "AI sales agent / sales follow-up automation",
    }),
    breadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "AI Sales Agent", path: aiSalesPageSeo.path },
    ]),
    faqJsonLd(aiSalesFaqs),
  ]
}

export function AiSalesAgentPage() {
  return (
    <div className="bg-paper text-ink">
      <Seo
        title={aiSalesPageSeo.title}
        description={aiSalesPageSeo.description}
        path={aiSalesPageSeo.path}
        keywords={[...aiSalesPageSeo.keywords]}
        jsonLd={jsonLd()}
      />

      {/* Hero — full-viewport cinematic background (pulls under transparent header) */}
      <section className="relative -mt-16 overflow-hidden">
        <CinematicAgentHero />
      </section>

      <section className="border-b border-line bg-paper">
        <div className="wrap py-12 sm:py-14">
          <Reveal>
            <SectionLabel>AI sales agent India</SectionLabel>
            <h2 className="mt-3 max-w-[22ch] font-serif text-[clamp(1.85rem,4vw,2.75rem)] leading-[0.98] tracking-[-0.03em]">
              {aiSalesPageSeo.h1}
            </h2>
            <p className="mt-4 max-w-3xl text-base leading-relaxed text-ink-soft sm:text-lg">
              {aiSalesPageSeo.intro}
            </p>
            <ul className="mt-6 grid gap-2 text-sm text-muted sm:grid-cols-2">
              <li>Automate follow-ups after no response — email + WhatsApp</li>
              <li>Sales sequence builder & drip campaigns with approval</li>
              <li>Lead reactivation / recycling for cold and old leads</li>
              <li>HubSpot / Zoho / WATI-style desk — built for NGOs & Indian SMBs</li>
              <li>Exhibition, demo & CSR outreach sequences</li>
              <li>Track leads in one place — scale outreach without hiring</li>
            </ul>
          </Reveal>
        </div>
      </section>

      {/* Integration flow — video-style player */}
      <section className="relative overflow-hidden border-b border-line bg-night text-paper">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_15%_0%,rgba(226,61,18,0.2),transparent_45%)]"
        />
        <div className="wrap relative grid gap-10 py-14 sm:py-16 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)] lg:items-center lg:gap-12">
          <Reveal>
            <SectionLabel tone="paper">Integration flow</SectionLabel>
            <MaskHeading className="mt-3 max-w-[14ch] font-serif text-[clamp(2rem,4.4vw,3.1rem)] leading-[0.96] tracking-[-0.03em] text-paper">
              From first click to sent follow-up.
            </MaskHeading>
            <p className="mt-4 max-w-[38ch] text-sm leading-relaxed text-paper/65 sm:text-base">
              Watch how channels connect, leads arrive, drafts wait for you, and every send lands in the audit log.
            </p>
          </Reveal>
          <Reveal delay={0.08}>
            <IntegrationFlowVideo />
          </Reveal>
        </div>
      </section>

      {/* Operating day — unique vertical dossier */}
      <section className="border-b border-line bg-foam">
        <div className="wrap py-16 sm:py-20">
          <Reveal>
            <SectionLabel>An operating day</SectionLabel>
            <MaskHeading className="mt-4 max-w-[18ch] font-serif text-[clamp(2rem,4.5vw,3.2rem)] leading-[0.96] tracking-[-0.03em]">
              What the agent actually does — from briefing to audit.
            </MaskHeading>
          </Reveal>

          <ol className="mt-12 space-y-0">
            {story.day.map((beat, index) => (
              <Reveal key={beat.time} delay={0.04 * index} as="li">
                <div className="grid gap-3 border-t border-ink/12 py-7 sm:grid-cols-[6.5rem_1fr] sm:gap-8">
                  <p className="font-serif text-2xl tracking-[-0.03em] text-accent tabular-nums">{beat.time}</p>
                  <div>
                    <p className="text-lg font-medium tracking-tight text-ink sm:text-xl">{beat.title}</p>
                    <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">{beat.text}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* Systems chapters */}
      <section className="border-b border-line bg-paper">
        <div className="wrap py-16 sm:py-20">
          <Reveal>
            <SectionLabel>What we built</SectionLabel>
            <MaskHeading className="mt-4 max-w-[16ch] font-serif text-[clamp(2rem,4.5vw,3.2rem)] leading-[0.96] tracking-[-0.03em]">
              Four systems. One agent.
            </MaskHeading>
          </Reveal>

          <div className="mt-14 space-y-14">
            {story.systems.map((system, index) => (
              <Reveal key={system.kicker} delay={0.05 * index}>
                <article className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted">{system.kicker}</p>
                    <h3 className="mt-3 font-serif text-[clamp(1.8rem,3.5vw,2.6rem)] leading-none tracking-[-0.03em]">
                      {system.title}
                    </h3>
                  </div>
                  <ul className="space-y-3 border-l border-ink/15 pl-5">
                    {system.points.map((point) => (
                      <li key={point} className="text-sm leading-relaxed text-ink-soft sm:text-base">
                        {point}
                      </li>
                    ))}
                  </ul>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Channel constellation — typographic, not pill cluster */}
      <section className="relative overflow-hidden border-b border-line bg-night text-paper">
        <div
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_0%,rgba(226,61,18,0.28),transparent_45%)]"
        />
        <div className="wrap relative py-16 sm:py-20">
          <Reveal>
            <SectionLabel tone="paper">Channels</SectionLabel>
            <MaskHeading className="mt-4 max-w-[16ch] font-serif text-[clamp(2rem,4.5vw,3.2rem)] leading-[0.96] tracking-[-0.03em] text-paper">
              Connect with the credentials developers actually use.
            </MaskHeading>
            <p className="mt-4 max-w-2xl text-sm text-paper/65 sm:text-base">
              Meta Ads, WhatsApp, Instagram, Google — Connect opens a form, verifies the token against the provider,
              then encrypts secrets. No fake “connected” click.
            </p>
          </Reveal>

          <div className="mt-12 columns-1 gap-x-12 sm:columns-2">
            {story.channels.map((channel, index) => (
              <Reveal key={channel.name} delay={0.03 * index}>
                <div className="mb-6 break-inside-avoid border-t border-paper/15 pt-4">
                  <p className="text-lg font-medium tracking-tight">{channel.name}</p>
                  <p className="mt-1 text-sm text-paper/55">{channel.detail}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Foundation strip */}
      <section className="border-b border-line bg-foam">
        <div className="wrap py-16 sm:py-20">
          <Reveal>
            <SectionLabel>Shared foundation</SectionLabel>
            <MaskHeading className="mt-4 max-w-[18ch] font-serif text-[clamp(2rem,4.5vw,3.2rem)] leading-[0.96] tracking-[-0.03em]">
              Built once. Used by every channel.
            </MaskHeading>
          </Reveal>

          <div className="mt-12 grid gap-10 sm:grid-cols-2">
            {story.foundation.map((item, index) => (
              <Reveal key={item.title} delay={0.04 * index}>
                <div className="border-t border-ink/15 pt-5">
                  <h3 className="text-lg font-medium tracking-tight">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">{item.text}</p>
                </div>
              </Reveal>
            ))}
          </div>

          <Reveal delay={0.12}>
            <p className="mt-14 max-w-3xl border-l-2 border-accent pl-4 text-sm leading-relaxed text-ink-soft sm:text-base">
              {story.stackNote}
            </p>
          </Reveal>
        </div>
      </section>

      {/* Pricing — separate from website fixed-scope packages */}
      <section id="agent-pricing" className="scroll-mt-24 border-b border-line bg-paper-2">
        <div className="wrap py-16 sm:py-20">
          <Reveal>
            <SectionLabel>Pricing</SectionLabel>
            <MaskHeading className="mt-4 max-w-[16ch] font-serif text-[clamp(2rem,4.5vw,3.2rem)] leading-[0.96] tracking-[-0.03em]">
              {story.pricing.headline}
            </MaskHeading>
            <p className="mt-4 max-w-2xl text-base text-ink-soft sm:text-lg">{story.pricing.lede}</p>
          </Reveal>

          <div className="mt-10 grid items-stretch gap-3 md:grid-cols-3 md:gap-px md:border md:border-line md:bg-line">
            {salesAgentPricing.plans.map((plan) => (
              <article
                key={plan.id}
                className="flex h-full flex-col rounded-lg border border-line bg-paper p-5 sm:p-6 md:rounded-none md:border-0 md:p-7"
              >
                <p className="h-4 text-[10px] font-medium uppercase tracking-[0.16em] text-accent">
                  {plan.popular ? "Most popular" : ""}
                </p>
                <h3 className="mt-3 font-serif text-2xl leading-tight">{plan.name}</h3>
                <p className="mt-4">
                  <span className="block h-4 font-sans text-[10px] font-medium uppercase tracking-[0.16em] text-muted">
                    Starting at
                  </span>
                  <span className="font-serif text-[2rem] leading-none tracking-[-0.03em]">
                    {formatRupees(plan.amount)}
                    <span className="ml-1 font-sans text-sm font-medium tracking-normal text-ink-soft">/month</span>
                  </span>
                </p>
                <ul className="mt-6 flex-1 space-y-3 text-sm">
                  {plan.includes.map((line) => (
                    <li key={line} className="border-t border-line pt-3">
                      {line}
                    </li>
                  ))}
                </ul>
                <Button
                  href={salesAgentPricing.ctaHref}
                  variant={plan.popular ? "primary" : "secondary"}
                  className="mt-8 w-full self-stretch"
                >
                  {salesAgentPricing.cta}
                </Button>
              </article>
            ))}
          </div>

          <ul className="mt-8 grid gap-2 text-sm leading-relaxed text-muted sm:grid-cols-2">
            {salesAgentPricing.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>

          <Reveal delay={0.08}>
            <Link to={story.pricing.linkHref} className="mt-8 inline-flex items-center gap-2 text-sm font-medium text-ink link-draw">
              {story.pricing.linkLabel}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Reveal>
        </div>
      </section>

      <FaqSeoSection
        tone="foam"
        title="AI sales agent FAQ — follow-ups, WhatsApp, templates & alternatives"
        faqs={aiSalesFaqs}
      />

      {/* Close */}
      <section className="bg-paper">
        <div className="wrap py-16 sm:py-24">
          <Reveal>
            <p className="font-serif text-[clamp(2.2rem,5vw,3.8rem)] leading-[0.94] tracking-[-0.03em]">
              Put the agent on your desk.
            </p>
            <p className="mt-4 max-w-xl text-base text-muted">
              Open the live Sales Agent for GoodKarma, or tell us which tenant and channels you need next.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button href="/crm" jelly>
                Launch AI Sales Agent
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </Button>
              <Link
                to="/workspace"
                className="inline-flex h-11 items-center gap-2 border border-ink/20 px-4 text-sm font-medium transition-colors hover:border-ink sm:h-12 sm:px-5"
              >
                Workspace
              </Link>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  )
}
