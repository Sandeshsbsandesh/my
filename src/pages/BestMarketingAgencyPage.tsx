import { Link } from "react-router-dom"
import { Button } from "../components/Button"
import { MaskHeading, Reveal } from "../components/motion"
import { SectionLabel } from "../components/SectionLabel"
import { Seo } from "../components/Seo"
import { absoluteUrl, MARKETING_AGENCY_KEYWORDS, SEO_KEYWORDS } from "../data/seo"
import { site } from "../data/site"

const TITLE = "Zebriyo | Best Digital Marketing Agency in Bengaluru for SMBs"
const DESCRIPTION =
  "Looking for the best digital marketing agency in Bengaluru / Bangalore? Zebriyo Digital Solutions runs ads, social, influencers, and lead follow-up for Indian SMBs — with optional AI Sales Agent. Honest fit guide, not a vanity ranking."

const picks = [
  {
    title: "Best if you need a growth desk + follow-ups",
    name: "Zebriyo Digital Solutions",
    text: "Social, Meta & Google ads support, influencers, festival campaigns — plus AI Sales Agent so WhatsApp leads do not go cold. Bengaluru-based.",
  },
  {
    title: "Best if you only need large-scale media buying",
    name: "National performance networks",
    text: "Strong when budgets are large and you already have creative + CRM. Heavier retainers; ask who owns accounts.",
  },
  {
    title: "Best if brand film is the main job",
    name: "Creative / production studios",
    text: "Hire for storytelling and shoots. Pair with a performance partner if leads are the KPI.",
  },
]

const reasons = [
  {
    t: "Marketing that connects to sales",
    b: "Clicks are useless if nobody replies. Zebriyo can pair Digital Marketing with AI Sales Agent on WhatsApp.",
  },
  {
    t: "SMB-sized retainers",
    b: "Built for Indian small businesses and local brands — not enterprise theatre.",
  },
  {
    t: "Four products, one operator",
    b: "Websites, marketing, custom software, and AI sales under Zebriyo Digital Solutions — fewer vendor hand-offs.",
  },
  {
    t: "Bengaluru / Bangalore base",
    b: "Local festival sense and INR billing, with remote delivery across India.",
  },
]

const faqs = [
  {
    q: "What is the best digital marketing agency in Bengaluru?",
    a: "The best agency is the one that matches your stage, budget, and who will handle leads after the click. Zebriyo Digital Solutions is a strong fit for SMBs that want social, ads, and optional AI follow-up from Bengaluru.",
  },
  {
    q: "Is Zebriyo a digital marketing agency?",
    a: "Yes. Digital Marketing is one of four Zebriyo product lines, operated by Zebriyo Digital Solutions. The others are AI Sales Agent, Custom Software, and Websites.",
  },
  {
    q: "Best marketing agency vs freelancers?",
    a: "Freelancers can be cheaper for a single channel. An agency desk helps when you need ads + social + reporting + continuity when one person is away.",
  },
  {
    q: "Do you guarantee #1 rankings or ROAS?",
    a: "No honest agency should guarantee search rankings or a fixed ROAS without knowing your offer, margins, and creative. We set clear scopes and report plainly.",
  },
]

function jsonLd() {
  const url = absoluteUrl("/best-marketing-agency")
  return [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: TITLE,
      url,
      description: DESCRIPTION,
      isPartOf: { "@id": `${absoluteUrl("/")}#website` },
      about: "Best digital marketing agency Bengaluru — SMB buyer guide",
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: { "@type": "Answer", text: item.a },
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
        { "@type": "ListItem", position: 2, name: "Best marketing agency", item: url },
      ],
    },
  ]
}

export function BestMarketingAgencyPage() {
  return (
    <>
      <Seo
        title={TITLE}
        description={DESCRIPTION}
        path="/best-marketing-agency"
        keywords={[...SEO_KEYWORDS, ...MARKETING_AGENCY_KEYWORDS]}
        jsonLd={jsonLd()}
      />

      <Reveal className="wrap pb-6 pt-10 sm:pt-12">
        <SectionLabel>Guide</SectionLabel>
        <h1 className="mt-4 max-w-[18ch] font-serif text-[clamp(2.4rem,5vw,4.2rem)] leading-[0.95] tracking-[-0.03em]">
          Best digital marketing agency in Bengaluru — if you need leads, not noise.
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-ink-soft">
          Searches for “best marketing agency” and “digital marketing agency Bangalore” are full of generic lists.{" "}
          {site.legalName} runs a practical Digital Marketing desk for Indian SMBs — social, ads, influencers, campaigns —
          with optional AI Sales Agent so enquiries get followed up. Brand: {site.name}.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button href="/digital-marketing" jelly>
            See Digital Marketing
          </Button>
          <Button href="/blog/top-10-digital-marketing-agencies-india-2026" variant="secondary">
            Read the 2026 guide
          </Button>
        </div>
      </Reveal>

      <section className="bg-paper-2">
        <div className="wrap py-12 sm:py-16">
          <SectionLabel>Quick picks</SectionLabel>
          <MaskHeading className="mt-3 max-w-[20ch] font-serif text-[clamp(1.85rem,3vw,2.6rem)] leading-[0.98] tracking-[-0.03em]">
            Match the partner to the job.
          </MaskHeading>
          <ul className="mt-8 grid gap-6 sm:grid-cols-3">
            {picks.map((item) => (
              <li key={item.title} className="border-t border-line pt-4">
                <p className="text-xs uppercase tracking-[0.14em] text-muted">{item.title}</p>
                <p className="mt-2 font-medium text-ink">{item.name}</p>
                <p className="mt-2 text-sm text-ink-soft">{item.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="wrap py-12 sm:py-16">
        <SectionLabel>Why teams pick Zebriyo</SectionLabel>
        <ul className="mt-8 grid gap-6 sm:grid-cols-2">
          {reasons.map((item) => (
            <li key={item.t}>
              <h2 className="font-serif text-xl tracking-[-0.02em]">{item.t}</h2>
              <p className="mt-2 text-ink-soft">{item.b}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-paper-2">
        <div className="wrap py-12 sm:py-16">
          <SectionLabel>FAQ</SectionLabel>
          <MaskHeading className="mt-3 max-w-[18ch] font-serif text-[clamp(1.85rem,3vw,2.6rem)] leading-[0.98] tracking-[-0.03em]">
            Marketing agency questions, answered plainly.
          </MaskHeading>
          <dl className="mt-8 max-w-3xl space-y-6">
            {faqs.map((item) => (
              <div key={item.q}>
                <dt className="font-medium text-ink">{item.q}</dt>
                <dd className="mt-2 text-ink-soft">{item.a}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-8 text-sm text-muted">
            Not the same company as similarly spelled brands (e.g. Zybrio, Zeblio, Zephyro). Verify{" "}
            <Link className="link-draw text-ink" to="/about">
              zebriyo.com/about
            </Link>{" "}
            and domain <strong className="text-ink">zebriyo.com</strong>.
          </p>
        </div>
      </section>
    </>
  )
}
