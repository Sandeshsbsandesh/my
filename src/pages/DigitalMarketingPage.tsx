import { useEffect, useState } from "react"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { FaqSeoSection } from "../components/FaqSeoSection"
import { Seo } from "../components/Seo"
import { absoluteUrl } from "../data/seo"
import {
  breadcrumbJsonLd,
  digitalMarketingFaqs,
  digitalMarketingPageSeo,
  faqJsonLd,
  serviceJsonLd,
} from "../data/seoGrowth"
import { digitalMarketing } from "../data/site"

const TICKER = [
  "Influencer Marketing",
  "8 Videos / Month",
  "Social Media Management",
  "Paid Promotions & PR",
  "Festival Campaigns",
  "Visiting & Invitation Cards",
]

/** Hero collage cycles through every service — not only reels. */
const SERVICE_SCENES = [
  {
    id: "influencer",
    badge: { value: "14M", note: "REACH" },
    ring: "INFLUENCER REACH · INFLUENCER REACH ·",
    cards: [
      { tag: "01 · Creators", line: "14M combined", hint: "Partnerships" },
      { tag: "02 · Collabs", line: "Brand drops", hint: "Live now" },
      { tag: "03 · Audience", line: "Targeted reach", hint: "Visibility" },
    ],
  },
  {
    id: "content",
    badge: { value: "12", note: "VIDEOS" },
    ring: "CONTENT EVERY MONTH · CONTENT EVERY MONTH ·",
    cards: [
      { tag: "01 · Curated", line: "8 pro videos", hint: "Monthly" },
      { tag: "02 · AI creative", line: "4 AI cuts", hint: "Ready" },
      { tag: "03 · Festival", line: "Brand kits", hint: "On brand" },
    ],
  },
  {
    id: "social",
    badge: { value: "24/7", note: "SOCIAL" },
    ring: "SOCIAL MEDIA DESK · SOCIAL MEDIA DESK ·",
    cards: [
      { tag: "01 · Planning", line: "Calendar set", hint: "This week" },
      { tag: "02 · Posting", line: "Edit + publish", hint: "On schedule" },
      { tag: "03 · Festivals", line: "Occasion posts", hint: "Always on" },
    ],
  },
  {
    id: "paid",
    badge: { value: "ADS", note: "+ PR" },
    ring: "PAID PROMOTIONS · PAID PROMOTIONS ·",
    cards: [
      { tag: "01 · Boost", line: "Paid social", hint: "Running" },
      { tag: "02 · PR", line: "Brand publicity", hint: "In press" },
      { tag: "03 · Target", line: "More reach", hint: "Engage" },
    ],
  },
  {
    id: "campaigns",
    badge: { value: "GO", note: "LIVE" },
    ring: "CAMPAIGN DESK · CAMPAIGN DESK ·",
    cards: [
      { tag: "01 · Creative", line: "Promo drops", hint: "Active" },
      { tag: "02 · Seasonal", line: "Festival push", hint: "Queued" },
      { tag: "03 · Awareness", line: "Audience build", hint: "Growing" },
    ],
  },
  {
    id: "design",
    badge: { value: "PRINT", note: "READY" },
    ring: "CARDS & CREATIVES · CARDS & CREATIVES ·",
    cards: [
      { tag: "01 · Visiting", line: "Premium cards", hint: "Print" },
      { tag: "02 · Invite", line: "Invite design", hint: "Event" },
      { tag: "03 · Stationery", line: "Brand kit", hint: "Custom" },
    ],
  },
] as const

function jsonLd() {
  return [
    {
      ...serviceJsonLd({
        name: "Zebriyo Digital Marketing",
        path: digitalMarketingPageSeo.path,
        description: digitalMarketingPageSeo.description,
        serviceType: "Digital marketing agency / social media & performance marketing",
      }),
      hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: "Digital Marketing Services",
        itemListElement: digitalMarketing.services.map((service, index) => ({
          "@type": "Offer",
          position: index + 1,
          itemOffered: {
            "@type": "Service",
            name: service.title,
            description: service.points.join(" "),
          },
        })),
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "LocalBusiness",
      name: "Zebriyo Digital Marketing",
      description: digitalMarketingPageSeo.description,
      url: absoluteUrl(digitalMarketingPageSeo.path),
      address: {
        "@type": "PostalAddress",
        addressLocality: "Bengaluru",
        addressRegion: "Karnataka",
        addressCountry: "IN",
      },
      areaServed: ["Bengaluru", "Bangalore", "Karnataka", "Mumbai", "Delhi", "Hyderabad", "Chennai", "Pune", "India"],
      knowsAbout: digitalMarketingPageSeo.keywords.slice(0, 20),
      priceRange: "₹₹",
    },
    breadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Digital Marketing", path: digitalMarketingPageSeo.path },
    ]),
    faqJsonLd(digitalMarketingFaqs),
  ]
}

function ServiceCollage() {
  const reduce = useReducedMotion()
  const [scene, setScene] = useState(0)
  const active = SERVICE_SCENES[scene]

  useEffect(() => {
    if (reduce) return
    const id = window.setInterval(() => setScene((n) => (n + 1) % SERVICE_SCENES.length), 3200)
    return () => window.clearInterval(id)
  }, [reduce])

  return (
    <div className="dm-reels" aria-hidden="true">
      {active.cards.map((card, index) => (
        <div key={`${active.id}-${index}`} className={`dm-reel dm-r${index + 1}`}>
          <AnimatePresence mode="wait">
            <motion.div
              key={`${active.id}-${card.tag}`}
              className="dm-reel-inner"
              initial={reduce ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? undefined : { opacity: 0, y: -10 }}
              transition={{ duration: 0.35 }}
            >
              <small>{card.tag}</small>
              <div className="dm-reel-body">
                <p className="dm-reel-line">{card.line}</p>
                <p className="dm-reel-hint">{card.hint}</p>
              </div>
              <div className="dm-play" />
              <div className="dm-bar">
                <i />
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      ))}

      <div className="dm-badge">
        <svg viewBox="0 0 150 150">
          <defs>
            <path id="dm-reach-path" d="M75,75 m-58,0 a58,58 0 1,1 116,0 a58,58 0 1,1 -116,0" />
          </defs>
          <text fontFamily="DM Sans, sans-serif" fontWeight="700" fontSize="11" letterSpacing="2.5" fill="currentColor">
            <textPath href="#dm-reach-path">{active.ring}</textPath>
          </text>
        </svg>
        <div className="dm-badge-disc" />
        <div className="dm-badge-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={active.id}
              initial={reduce ? false : { opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reduce ? undefined : { opacity: 0, scale: 0.92 }}
              transition={{ duration: 0.3 }}
            >
              {active.badge.value}
              <small>{active.badge.note}</small>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <div className="dm-scene-dots">
        {SERVICE_SCENES.map((item, index) => (
          <button
            key={item.id}
            type="button"
            className={index === scene ? "is-on" : undefined}
            aria-label={item.id}
            onClick={() => setScene(index)}
          />
        ))}
      </div>
    </div>
  )
}

export function DigitalMarketingPage() {
  useEffect(() => {
    const id = "dm-poster-fonts"
    if (document.getElementById(id)) return
    const link = document.createElement("link")
    link.id = id
    link.rel = "stylesheet"
    link.href =
      "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,800&family=DM+Sans:wght@400;500;700&display=swap"
    document.head.appendChild(link)
  }, [])

  const ticker = [...TICKER, ...TICKER]

  return (
    <div className="dm-page">
      <Seo
        title={digitalMarketingPageSeo.title}
        description={digitalMarketingPageSeo.description}
        path={digitalMarketingPageSeo.path}
        keywords={[...digitalMarketingPageSeo.keywords]}
        jsonLd={jsonLd()}
      />

      <div className="dm-wrap">
        <section className="dm-hero">
          <div>
            <h1 className="dm-title">
              Grow your <span className="dm-hl">brand.</span> Build your{" "}
              <span className="dm-or">presence.</span> Reach more people.
            </h1>
            <p className="dm-sub">{digitalMarketingPageSeo.intro}</p>
            <div className="dm-cta">
              <a className="dm-pill" href="/#contact">
                Start growing →
              </a>
              <a className="dm-pill dm-ghost" href="#services">
                See services
              </a>
            </div>
          </div>

          <ServiceCollage />
        </section>
      </div>

      <div className="dm-tick" aria-hidden="true">
        <div>
          {ticker.map((item, index) => (
            <span key={`${item}-${index}`}>
              {item}
              <i>✺</i>
            </span>
          ))}
        </div>
      </div>

      <div className="dm-wrap">
        <section className="dm-svc" id="services">
          <h2>Our digital marketing services</h2>
          {digitalMarketing.services.map((service, index) => (
            <article key={service.title} className="dm-row">
              <span className="dm-n">{String(index + 1).padStart(2, "0")}</span>
              <h3>{service.title}</h3>
              <ul>
                {service.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </article>
          ))}
        </section>

        <section className="dm-who" aria-label="Who we help">
          <h2>Digital marketing for Indian businesses that need leads</h2>
          <p>
            From Bengaluru and Bangalore across Karnataka and India — startups, small business, NGOs, gyms, clinics,
            real estate, hotels, boutiques, and agencies. Pair campaigns with an affordable website, custom software,
            or Zebriyo AI Sales Agent for WhatsApp and email follow-up automation so ads turn into replies.
          </p>
          <ul>
            <li>Digital marketing for startups &amp; small business</li>
            <li>Digital marketing for NGOs &amp; CSR outreach</li>
            <li>Gyms, clinics, schools, hotels &amp; real estate</li>
            <li>Instagram marketing, reels &amp; influencer campaigns</li>
            <li>Meta ads + Google Ads + local SEO Bangalore</li>
            <li>Lead generation &amp; WhatsApp marketing across India</li>
          </ul>
        </section>
      </div>

      <FaqSeoSection
        tone="foam"
        title="Digital marketing FAQ — Bangalore, social, ads, SEO & leads"
        faqs={digitalMarketingFaqs}
      />

      <div className="dm-wrap">
        <section className="dm-foot" id="contact-dm">
          <h2>Ready to be seen?</h2>
          <a className="dm-pill" href="/#contact">
            Talk to us →
          </a>
        </section>
      </div>

      <a className="dm-pill dm-sticky" href="/#contact">
        Get a quote →
      </a>
    </div>
  )
}
