import { faqs, formatRupees, pricingGroups, site } from "./site"

export const SEO_KEYWORDS = [
  "Zebriyo",
  "Zebriyo website",
  "Zebriyo website maker",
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
  "website development company Bengaluru",
  "website design for small business",
  "affordable website for business India",
  "website with lead capture",
  "landing page design for lead generation",
  "done for you website maker",
  "best animated website",
  "best looking websites",
  "coolest website",
  "animated website maker",
  "business website",
  "website with CRM",
  "CA website",
  "chartered accountant website",
  "CS website",
  "company secretary website",
  "startup website",
  "hotel website",
  "hotel website maker",
  "NGO website",
  "NGO website makers",
  "school website",
  "college website",
  "clinic website",
  "Instagram website",
  "influencer website",
  "portfolio maker",
  "influencer marketing agency India",
  "social media management services",
  "Bengaluru",
  "Bangalore",
  "Mumbai",
  "Thane",
  "Delhi",
  "Hyderabad",
  "Chennai",
  "Pune",
  "for Indian businesses",
]

export const HOME_TITLE = "Zebriyo | AI Sales Agent, Digital Marketing, Custom Software & Websites India"
export const HOME_DESCRIPTION =
  "Zebriyo — AI sales agent, digital marketing agency in Bengaluru / Bangalore, custom software development, and affordable websites for Indian businesses. WhatsApp follow-up automation, lead generation, social media, Meta & Google Ads, and done-for-you website preview in 24 hours."

export const audiences = [
  {
    id: "affordable",
    title: "Affordable website maker",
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
    title: "Cheap website maker",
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
      name: site.name,
      alternateName: [
        "Zebriyo",
        "Zebriyo.com",
        "Zebriyo AI Sales Agent",
        "Zebriyo digital marketing",
        "Zebriyo custom software",
        "Zebriyo website maker",
        site.legalName,
      ],
      legalName: site.legalName,
      url,
      logo: {
        "@type": "ImageObject",
        url: absoluteUrl("/zebriyo-icon.png"),
        contentUrl: absoluteUrl("/zebriyo-icon.png"),
        width: 512,
        height: 512,
        caption: "Zebriyo logo",
      },
      image: [absoluteUrl("/zebriyo-icon.png"), absoluteUrl("/og.png"), absoluteUrl("/zebriyo-logo.png")],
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
      brand: { "@type": "Brand", name: site.name },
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
        "Digital marketing services",
        "Influencer marketing",
        "Lead generation",
        "Affordable website maker",
        "Animated websites",
        "Best looking websites",
        "CA websites",
        "CS websites",
        "Startup websites",
        "Hotel websites",
        "NGO websites",
        "School websites",
        "College websites",
        "Clinic websites",
        "Instagram websites",
        "Influencer websites",
        "Portfolio websites",
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "ProfessionalService",
      "@id": `${url}#service`,
      name: "Zebriyo website maker",
      url,
      image: absoluteUrl("/og.png"),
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
        "Affordable website maker",
        "Animated website design",
        "CA website design",
        "CS website design",
        "Startup website design",
        "Hotel website design",
        "NGO website design",
        "School website design",
        "College website design",
        "Clinic website design",
        "Instagram website design",
        "Influencer website design",
        "Portfolio website design",
      ],
      brand: { "@id": `${url}#organization` },
      hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: "Zebriyo website plans",
        itemListElement: offers(),
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": `${url}#website`,
      url,
      name: site.name,
      alternateName: "Zebriyo website maker",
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
        "Send your details to Zebriyo, an affordable website maker. You get a working preview of the main page the next day.",
    },
  ]
}
