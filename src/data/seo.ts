import { faqs, formatRupees, pricingGroups, site } from "./site"
import { testimonials } from "./testimonials"

/** Default meta keywords for homepage + most pages. Keep website-maker terms off this list so Google/AI do not over-weight that framing. */
export const SEO_KEYWORDS = [
  "Zebriyo",
  "Zebriyo Digital Solutions",
  "AI sales agent",
  "AI sales agent India",
  "AI sales agent Bangalore",
  "AI sales assistant",
  "AI SDR",
  "sales follow-up automation",
  "lead follow-up bot",
  "WhatsApp follow-up automation",
  "WhatsApp marketing automation",
  "WhatsApp CRM",
  "lead reactivation software",
  "sales sequence builder",
  "HubSpot alternative India",
  "Zoho CRM alternative",
  "WATI alternative",
  "Interakt alternative",
  "digital marketing agency Bengaluru",
  "digital marketing agency Bangalore",
  "digital marketing services Bangalore",
  "social media marketing agency Bangalore",
  "performance marketing agency India",
  "Google Ads agency Bangalore",
  "Meta ads agency India",
  "branding and logo design services",
  "custom software development Bangalore",
  "custom software development India",
  "custom CRM development India",
  "bespoke software Bangalore",
  "lead generation agency India",
  "website development company Bengaluru",
  "website design for small business",
  "affordable website for business India",
  "website with lead capture",
  "landing page design for lead generation",
  "best animated website",
  "best looking websites",
  "business website",
  "website with CRM",
  "CA website",
  "startup website",
  "hotel website",
  "NGO website",
  "school website",
  "clinic website",
  "Instagram website",
  "influencer website",
  "portfolio website",
  "influencer marketing agency India",
  "social media management services",
  "Bengaluru",
  "Bangalore",
  "for Indian businesses",
]

/** Only for /best-website-maker and similar intent pages — not homepage. */
export const WEBSITE_MAKER_KEYWORDS = [
  "best website maker",
  "best website makers",
  "best website maker India",
  "best website maker for small business",
  "10 best website makers",
  "affordable website maker",
  "affordable website maker India",
  "cheap website maker",
  "cheap website maker India",
  "website maker India",
  "website maker Bengaluru",
  "done for you website maker",
  "animated website maker",
  "Zebriyo websites",
]

/** Only for /best-marketing-agency and related guides — not homepage dump. */
export const MARKETING_AGENCY_KEYWORDS = [
  "best digital marketing agency India",
  "best marketing agency Bengaluru",
  "best marketing agency Bangalore",
  "digital marketing agency Bengaluru",
  "digital marketing agency Bangalore",
  "top digital marketing agencies India",
  "performance marketing agency India",
  "social media marketing agency Bangalore",
  "lead generation agency India",
  "Zebriyo Digital Solutions marketing",
]

export const HOME_TITLE = "Zebriyo | AI Sales Agent, Digital Marketing, Custom Software & Websites India"
export const HOME_DESCRIPTION =
  "Zebriyo Digital Solutions — AI sales agent, digital marketing agency in Bengaluru / Bangalore, custom software development, and done-for-you websites for Indian businesses. WhatsApp follow-up automation, lead generation, Meta & Google Ads, and website preview in 24 hours."

/** Cache-bust when OG art changes so Google SERP thumbnails refresh. */
export const OG_IMAGE = "/og.png?v=20261211"

export const audiences = [
  {
    id: "affordable",
    title: "Affordable websites",
    text: "From ₹1,999/month.",
  },
  {
    id: "business",
    title: "Business websites",
    text: "Shops, clinics, hotels, studios.",
  },
  {
    id: "instagram",
    title: "Instagram websites",
    text: "More than a link in bio.",
  },
  {
    id: "influencer",
    title: "Influencer websites",
    text: "A site you own.",
  },
  {
    id: "portfolio",
    title: "Portfolio makers",
    text: "The work, then contact.",
  },
  {
    id: "startup",
    title: "Startup websites",
    text: "Product, audience, one next step.",
  },
  {
    id: "landing",
    title: "Landing pages",
    text: "One offer. One action.",
  },
  {
    id: "cheap",
    title: "Budget websites",
    text: "Starter Care at ₹1,999/month.",
  },
  {
    id: "animated",
    title: "Animated websites",
    text: "The coolest look, without the wait.",
  },
] as const

export const sectors = [
  {
    id: "ca",
    title: "CA websites",
    text: "Firm, services, enquire.",
  },
  {
    id: "cs",
    title: "CS websites",
    text: "Filings, retainers, contact.",
  },
  {
    id: "startups",
    title: "Startup websites",
    text: "Product and one next step.",
  },
  {
    id: "hotels",
    title: "Hotel websites",
    text: "Rooms and book now.",
    href: "/work?preview=hotel",
  },
  {
    id: "ngo",
    title: "NGO websites",
    text: "Mission, donate, volunteer.",
    href: "/work?preview=ngo",
  },
  {
    id: "school",
    title: "School websites",
    text: "Admissions and notices.",
  },
  {
    id: "college",
    title: "College websites",
    text: "Courses and enquiries.",
  },
  {
    id: "clinic",
    title: "Clinic websites",
    text: "Doctors and book appointment.",
    href: "/work?preview=clinic",
  },
] as const

export const previewSeo: Record<string, { title: string; description: string }> = {
  influencer: {
    title: "Zebriyo | Instagram Influencer Website Sample",
    description: "Sample influencer website by Zebriyo. See how an Instagram creator site can hold work, views, and contact — not a client project.",
  },
  boutique: {
    title: "Zebriyo | Boutique Website Sample",
    description: "Sample clothing boutique website with cart and buy now. An example layout from Zebriyo, not a client project.",
  },
  clinic: {
    title: "Zebriyo | Clinic Website Sample",
    description: "Sample clinic website with appointment booking. An example business website layout from Zebriyo, not a client project.",
  },
  jewellery: {
    title: "Zebriyo | Jewellery Shop Website Sample",
    description: "Sample jewellery shop website with buy now and cart. An example business website from Zebriyo, not a client project.",
  },
  hotel: {
    title: "Zebriyo | Hotel Website Sample",
    description: "Sample hotel website with book now. An example business website layout from Zebriyo, not a client project.",
  },
  ngo: {
    title: "Zebriyo | NGO Website Sample",
    description:
      "Sample NGO website with Donate now, causes, and support paths. An example charity layout from Zebriyo, not a client project.",
  },
}

export function siteOrigin() {
  const fromSite = site.url.replace(/\/$/, "")
  if (fromSite) return fromSite
  const fromEnv = String(import.meta.env.VITE_SITE_URL || "").replace(/\/$/, "")
  if (fromEnv) return fromEnv
  if (typeof window !== "undefined") return window.location.origin
  return ""
}

export function absoluteUrl(path: string) {
  const origin = siteOrigin()
  const suffix = path.startsWith("/") ? path : `/${path}`
  return origin ? `${origin}${suffix}` : suffix
}

function offers() {
  return pricingGroups.flatMap((group) =>
    group.plans.map((plan) => ({
      "@type": "Offer",
      name: `${plan.name} — ${group.label}`,
      price: plan.amount,
      priceCurrency: "INR",
      availability: "https://schema.org/InStock",
      url: absoluteUrl("/start"),
      description: `${plan.name} website plan from ${formatRupees(plan.amount)}${group.id === "month" ? " per month" : ""}.`,
    })),
  )
}

export function homeJsonLd() {
  const url = absoluteUrl("/")
  return [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": `${url}#organization`,
      // Legal name first so AI/search entity matching finds “Zebriyo Digital Solutions”.
      name: site.legalName,
      alternateName: [
        site.name,
        "Zebriyo",
        "Zebriyo.com",
        site.googleBusinessName,
        "Zebriyo AI Sales Agent",
        "Zebriyo digital marketing",
        "Zebriyo custom software",
        "Zebriyo websites",
      ],
      legalName: site.legalName,
      disambiguatingDescription:
        "Zebriyo Digital Solutions (brand: Zebriyo) operates zebriyo.com from Bengaluru, India. Not the same as similarly spelled brands such as Zybrio, Zeblio, Zephyro, or Zebrino marble products.",
      url,
      logo: {
        "@type": "ImageObject",
        url: absoluteUrl("/zebriyo-icon.png"),
        contentUrl: absoluteUrl("/zebriyo-icon.png"),
        width: 512,
        height: 512,
        caption: "Zebriyo Digital Solutions logo",
      },
      image: [absoluteUrl("/zebriyo-icon.png"), absoluteUrl(OG_IMAGE), absoluteUrl("/zebriyo-logo.png")],
      description: HOME_DESCRIPTION,
      slogan: "Go Beyond. Grow Bigger.",
      email: site.email || undefined,
      telephone: site.phone ? `+91${site.phone.replace(/\D/g, "")}` : undefined,
      taxID: site.gstin || undefined,
      address: {
        "@type": "PostalAddress",
        addressLocality: site.city,
        addressRegion: site.region,
        addressCountry: "IN",
      },
      areaServed: ["IN", "Worldwide"],
      sameAs: [
        site.linkedin,
        "https://www.instagram.com/zebriyo.co/",
        absoluteUrl("/about"),
        absoluteUrl("/llms.txt"),
        absoluteUrl("/blog"),
      ],
      brand: { "@type": "Brand", name: site.name, url },
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "customer support",
        email: site.email || undefined,
        telephone: site.phone ? `+91${site.phone.replace(/\D/g, "")}` : undefined,
        areaServed: "IN",
        availableLanguage: ["English", "Hindi"],
      },
      knowsAbout: [
        "AI sales agent",
        "Sales follow-up automation",
        "WhatsApp CRM",
        "Digital marketing agency",
        "Digital marketing services",
        "Performance marketing",
        "Custom software development",
        "Influencer marketing",
        "Lead generation",
        "Done-for-you websites",
        "Animated websites",
        "Business websites",
        "Instagram websites",
        "Influencer websites",
        "Portfolio websites",
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      "@id": `${url}#products`,
      name: "Zebriyo products and services",
      description:
        "Four product lines: AI Sales Agent, Digital Marketing, Custom Software, and Websites.",
      numberOfItems: 4,
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          item: {
            "@type": "SoftwareApplication",
            name: "Zebriyo AI Sales Agent",
            url: absoluteUrl("/ai-sales-agent"),
            applicationCategory: "BusinessApplication",
            description:
              "AI sales follow-ups, WhatsApp CRM, lead sequences, reply detection, and Meta Lead Ads sync for Indian businesses.",
          },
        },
        {
          "@type": "ListItem",
          position: 2,
          item: {
            "@type": "Service",
            name: "Zebriyo Digital Marketing",
            url: absoluteUrl("/digital-marketing"),
            description:
              "Digital marketing agency services in Bengaluru: social media, Meta ads, Google Ads, influencer marketing, and lead generation.",
          },
        },
        {
          "@type": "ListItem",
          position: 3,
          item: {
            "@type": "Service",
            name: "Zebriyo Custom Software",
            url: absoluteUrl("/custom-software"),
            description: "Custom software development and business systems for Indian companies.",
          },
        },
        {
          "@type": "ListItem",
          position: 4,
          item: {
            "@type": "Service",
            name: "Zebriyo Websites",
            url: absoluteUrl("/start"),
            description:
              "Done-for-you websites with a working main-page preview in 24 hours and monthly care from ₹1,999.",
          },
        },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "ProfessionalService",
      "@id": `${url}#service`,
      name: "Zebriyo digital products",
      alternateName: ["Zebriyo AI Sales Agent", "Zebriyo digital marketing", "Zebriyo websites"],
      url,
      image: absoluteUrl(OG_IMAGE),
      description: HOME_DESCRIPTION,
      priceRange: "₹₹",
      email: site.email || undefined,
      telephone: site.phone ? `+91${site.phone.replace(/\D/g, "")}` : undefined,
      address: {
        "@type": "PostalAddress",
        addressLocality: site.city,
        addressRegion: site.region,
        addressCountry: "IN",
      },
      areaServed: { "@type": "Country", name: "India" },
      provider: { "@id": `${url}#organization` },
      serviceType: [
        "AI sales agent",
        "WhatsApp sales automation",
        "Digital marketing agency",
        "Performance marketing",
        "Custom software development",
        "Done-for-you website design",
        "Animated website design",
        "Business website design",
        "Instagram website design",
        "Influencer website design",
      ],
      brand: { "@id": `${url}#organization` },
      hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: "Zebriyo products and website plans",
        itemListElement: offers(),
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": `${url}#website`,
      url,
      name: site.name,
      alternateName: ["Zebriyo", "Zebriyo AI Sales Agent", "Zebriyo digital products"],
      description: HOME_DESCRIPTION,
      inLanguage: "en-IN",
      publisher: { "@id": `${url}#organization` },
      potentialAction: {
        "@type": "SearchAction",
        target: `${url}/work?preview={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      "@id": `${url}#testimonials`,
      name: "Zebriyo client testimonials",
      description:
        "Published client feedback for Zebriyo Digital Solutions. Distinct from /work sample layouts, which are placeholders.",
      url: absoluteUrl("/testimonials"),
      numberOfItems: testimonials.length,
      itemListElement: testimonials.map((item, i) => ({
        "@type": "ListItem",
        position: i + 1,
        item: {
          "@type": "Review",
          author: { "@type": "Person", name: item.name },
          reviewBody: item.quote,
          name: item.tagline || `${item.name} — ${item.about}`,
          itemReviewed: { "@id": `${url}#organization` },
        },
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "@id": `${url}#faq`,
      mainEntity: faqs.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: { "@type": "Answer", text: item.a },
      })),
    },
  ]
}

export function workJsonLd() {
  const url = absoluteUrl("/work")
  return [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: "Zebriyo website examples — business, Instagram, influencer, portfolio",
      url,
      description:
        "Sample business websites, Instagram websites, influencer websites, and portfolio websites from Zebriyo. Placeholder layouts, not client projects.",
      isPartOf: { "@id": `${absoluteUrl("/")}#website` },
    },
  ]
}

export function startJsonLd() {
  return [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: "Zebriyo — get a website preview in 24 hours",
      url: absoluteUrl("/start"),
      description:
        "Send your details to Zebriyo for a done-for-you website. You get a working preview of the main page the next day. Websites are one of four Zebriyo product lines.",
    },
  ]
}
