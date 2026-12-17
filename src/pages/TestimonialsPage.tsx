import { Link } from "react-router-dom"
import { Button } from "../components/Button"
import { Reveal } from "../components/motion"
import { SectionLabel } from "../components/SectionLabel"
import { Seo } from "../components/Seo"
import { absoluteUrl } from "../data/seo"
import { testimonials } from "../data/testimonials"
import { site } from "../data/site"

const TITLE = "Zebriyo Client Testimonials & Feedback | Zebriyo Digital Solutions"
const DESCRIPTION =
  "Real client feedback for Zebriyo Digital Solutions (Bengaluru): websites, digital marketing, and AI Sales Agent. Quotes from Shobhaamma Charitable Foundation, Veerabhadreshwara Temple Trust (Avargolla), pretty_glitzz collections, and Urbanease — plus a link to submit feedback."

function jsonLd() {
  const url = absoluteUrl("/testimonials")
  return [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: TITLE,
      url,
      description: DESCRIPTION,
      isPartOf: { "@id": `${absoluteUrl("/")}#website` },
      about: { "@id": `${absoluteUrl("/")}#organization` },
    },
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: "Zebriyo client testimonials",
      numberOfItems: testimonials.length,
      itemListElement: testimonials.map((item, i) => ({
        "@type": "ListItem",
        position: i + 1,
        item: {
          "@type": "Review",
          author: { "@type": "Person", name: item.name },
          reviewBody: item.quote,
          name: item.tagline || `${item.name} on ${item.about}`,
          itemReviewed: {
            "@type": "Organization",
            name: site.legalName,
            url: absoluteUrl("/"),
            brand: { "@type": "Brand", name: site.name },
          },
        },
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
        { "@type": "ListItem", position: 2, name: "Testimonials", item: url },
      ],
    },
  ]
}

export function TestimonialsPage() {
  return (
    <>
      <Seo title={TITLE} description={DESCRIPTION} path="/testimonials" jsonLd={jsonLd()} />
      <Reveal className="wrap pb-6 pt-10 sm:pt-12">
        <SectionLabel>Testimonials</SectionLabel>
        <h1 className="mt-4 max-w-[20ch] font-serif text-[clamp(2.2rem,4.5vw,3.6rem)] leading-[0.96] tracking-[-0.03em]">
          Client feedback for Zebriyo Digital Solutions
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-ink-soft">
          These are published client notes from people who worked with {site.name}. They are not invented marketing
          copy. Sample layouts on{" "}
          <Link className="link-draw text-ink" to="/work">
            /work
          </Link>{" "}
          are placeholders — different from these testimonials.
        </p>
      </Reveal>

      <section className="wrap max-w-3xl space-y-8 pb-12">
        {testimonials.map((item) => (
          <article key={item.id} className="border-t border-line pt-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">{item.about}</p>
            {item.tagline ? (
              <h2 className="mt-2 font-serif text-xl tracking-[-0.02em] text-ink">{item.tagline}</h2>
            ) : null}
            <blockquote className="mt-3 text-base leading-relaxed text-ink-soft">“{item.quote}”</blockquote>
            <p className="mt-3 text-sm font-semibold text-ink">{item.name}</p>
            <p className="text-sm text-muted">{item.role}</p>
            {item.href ? (
              <p className="mt-2 text-sm">
                <a className="link-draw text-ink" href={item.href} target="_blank" rel="noreferrer">
                  {item.href.replace(/^https?:\/\//, "")}
                </a>
              </p>
            ) : null}
          </article>
        ))}
      </section>

      <div className="wrap flex flex-col gap-3 border-t border-line py-10 sm:flex-row">
        <Button href="/feedback" jelly>
          Submit client feedback
        </Button>
        <Button href="/start" variant="secondary">
          Get a website preview
        </Button>
      </div>
    </>
  )
}
