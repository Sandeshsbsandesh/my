/** Brand, contact, and marketing copy. Edit this file to change the site. */

export const site = {
  name: "Zebriyo",
  /**
   * Production origin with no trailing slash, e.g. "https://zebriyo.com".
   * Leave empty to use the current host for canonical URLs.
   */
  url: "https://zebriyo.com",
  /** Legal / trading business name behind the Zebriyo brand. */
  legalName: "Zebriyo Digital Solutions",
  /** Exact name on Google Business Profile (for local SEO / NAP consistency). */
  googleBusinessName: "Zebriyo Digital Solutions",
  /**
   * GSTIN. Leave empty until confirmed — UI shows a short “publishing shortly” note.
   * Replace with the real number when ready (e.g. "29XXXXXXXXXXXXX").
   */
  gstin: "",
  city: "Bengaluru",
  region: "Karnataka",
  country: "India",
  /**
   * Public support inbox shown on the site and in mailto links.
   */
  email: "hello@zebriyo.com",
  /**
   * Country code + number, digits only. Example: "919876543210".
   * Leave empty to hide the WhatsApp link.
   */
  whatsapp: "917483735177",
  /** Local digits only (no country code) for tel: links and display. */
  phone: "7483735177",
  /** Official LinkedIn company page. */
  linkedin: "https://www.linkedin.com/company/zebriyo",
  description:
    "Digital products and technology from Zebriyo — websites, AI sales automation, and business tools that move companies forward.",
}

/** Public products under the Zebriyo parent brand. */
export const products = [
  {
    id: "websites",
    name: "Websites",
    tagline: "Your digital identity.",
    summary: "Done-for-you builds with fixed scope and fixed price — preview in 24 hours, care from ₹1,999/month.",
    href: "/#make",
    cta: "Learn more",
    workspaceHref: "/workspace#website",
    status: "active" as const,
    tone: "plain" as const,
    facts: [
      { label: "Preview", value: "In 24 hours" },
      { label: "Pricing", value: "Fixed scope, fixed price" },
      { label: "Care", value: "From ₹1,999 a month" },
    ],
    metrics: ["Website visits", "Enquiries", "Content", "Orders"],
  },
  {
    id: "ai-sales-agent",
    name: "AI Sales Agent",
    tagline: "Your intelligent sales assistant.",
    summary: "A monthly product desk — leads, approvals, WhatsApp, Meta Lead Ads, calendar, and audit.",
    href: "/ai-sales-agent",
    cta: "Open the agent",
    workspaceHref: "/crm",
    status: "active" as const,
    tone: "panel" as const,
    facts: [
      { label: "Leads", value: "Imported and tracked" },
      { label: "Approvals", value: "You review every draft" },
      { label: "Channels", value: "WhatsApp, Meta Lead Ads" },
      { label: "Control", value: "Calendar and audit log" },
    ],
    metrics: ["Leads", "Follow-ups", "AI messages", "Conversions"],
  },
]

export const services = [
  {
    title: "Website design & care",
    text: "New sites, revamps, and monthly care so your digital identity stays sharp.",
  },
  {
    title: "Business automation",
    text: "Sales follow-ups, lead workflows, and AI messaging wired to how your team sells.",
  },
  {
    title: "Product onboarding",
    text: "We set up Zebriyo products for your organisation — branding, users, and first workflows.",
  },
]

export function phoneDisplay() {
  const digits = site.phone.replace(/\D/g, "")
  if (digits.length === 10) {
    return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`
  }
  return site.phone ? `+91 ${site.phone}` : ""
}

export function phoneHref() {
  const digits = site.phone.replace(/\D/g, "")
  if (!digits) return ""
  return `tel:+91${digits}`
}

export function gstinLabel() {
  return site.gstin.trim() || "Publishing shortly"
}

export const legalLinks = [
  { label: "About", href: "/about" },
  { label: "Feedback", href: "/feedback" },
  { label: "Privacy", href: "/privacy" },
  { label: "Terms", href: "/terms" },
  { label: "Refunds", href: "/refund" },
]

export const nav = [
  { label: "Websites", href: "/#make" },
  { label: "Digital Marketing", href: "/digital-marketing" },
  { label: "AI Sales Agent", href: "/ai-sales-agent" },
  { label: "Custom Software", href: "/custom-software" },
  { label: "Pricing", href: "/#pricing" },
  { label: "Contact", href: "/#contact" },
]

export const digitalMarketing = {
  eyebrow: "Digital Marketing",
  headline: "Grow Your Brand. Build Your Presence. Reach More People.",
  lede: "From creative content to influencer collaborations and paid promotions, we help your brand stay visible, connect with the right audience, and turn attention into growth.",
  servicesLabel: "Our Digital Marketing Services",
  services: [
    {
      title: "Influencer Marketing",
      points: [
        "Collaborations with influencers with a combined reach of 14 million.",
        "Brand promotions through influencer partnerships.",
        "Targeted audience reach and visibility.",
      ],
    },
    {
      title: "Monthly Content Creation",
      points: [
        "8 professionally curated videos every month.",
        "4 AI-powered creative videos every month.",
        "Engaging content tailored to your brand.",
      ],
    },
    {
      title: "Social Media Management",
      points: [
        "Complete social media account handling.",
        "Content planning, editing and posting.",
        "Festival wishes, creatives and special occasion posts.",
        "Consistent brand presence across platforms.",
      ],
    },
    {
      title: "Paid Promotions & PR",
      points: [
        "Paid social media promotions.",
        "Brand publicity and PR activities.",
        "Targeted campaigns to increase visibility and engagement.",
      ],
    },
    {
      title: "Campaign Management",
      points: [
        "Creative promotional campaigns.",
        "Seasonal and festival campaigns.",
        "Brand awareness and audience engagement campaigns.",
      ],
    },
    {
      title: "Business & Invitation Designing",
      points: [
        "Premium visiting card design and printing.",
        "Invitation card design and printing.",
        "Custom business stationery and promotional creatives.",
      ],
    },
  ],
}

export const footerNav = [
  { label: "Products", href: "/#products" },
  { label: "How it works", href: "/#process" },
  { label: "Work", href: "/work" },
  { label: "About", href: "/about" },
  { label: "Testimonials", href: "/testimonials" },
  { label: "Contact", href: "/#contact" },
  { label: "Workspace", href: "/workspace" },
  { label: "Best website maker", href: "/best-website-maker" },
  { label: "Best marketing agency", href: "/best-marketing-agency" },
  { label: "Blog", href: "/blog" },
  { label: "Digital Marketing", href: "/digital-marketing" },
  { label: "AI Sales Agent", href: "/ai-sales-agent" },
  { label: "Custom Software", href: "/custom-software" },
  { label: "FAQ", href: "/#faq" },
]

export const footerServices = [
  { label: "Websites", href: "/#make" },
  { label: "Digital Marketing", href: "/digital-marketing" },
  { label: "AI Sales Agent", href: "/ai-sales-agent" },
  { label: "Custom Software", href: "/custom-software" },
  { label: "Affordable website maker", href: "/best-website-maker" },
  { label: "Digital marketing agency", href: "/best-marketing-agency" },
  { label: "Guides & blog", href: "/blog" },
  { label: "Business websites", href: "/work" },
  { label: "Instagram websites", href: "/work?preview=influencer" },
  { label: "Influencer websites", href: "/work?preview=influencer" },
  { label: "Portfolio websites", href: "/work" },
  { label: "Hotel, clinic, shop samples", href: "/work" },
  { label: "CA and CS websites", href: "/#sectors" },
]

export const promises = [
  {
    index: "01",
    title: "Ready in 24 hours",
    text: "You see a working preview the day after you send your details.",
  },
  {
    index: "02",
    title: "No calls needed",
    text: "Share your changes by email or WhatsApp.",
  },
  {
    index: "03",
    title: "One fixed price",
    text: "Care starts at ₹1,999 a month. A new site is a separate fixed quote, shown before you pay.",
  },
]

export const prototypeNeeds = [
  "What your website should do (sell, get enquiries, show your work)",
  "The pages you want",
  "Your logo, photos and links, if you have them",
]

export const projectTypes = [
  {
    id: "creator",
    label: "Creator or influencer",
    detail: "A portfolio for a channel, page, or personal brand.",
  },
  {
    id: "startup",
    label: "Startup",
    detail: "A product site or company site for something new.",
  },
  {
    id: "business",
    label: "Business",
    detail: "A site for a studio, shop, practice, or operating business.",
  },
  {
    id: "landing",
    label: "Landing page",
    detail: "One page for an offer, launch, or campaign.",
  },
  {
    id: "revamp",
    label: "Revamp",
    detail: "Replace a website that already exists.",
  },
] as const

export type ProjectType = (typeof projectTypes)[number]["id"]

export function isProjectType(value: unknown): value is ProjectType {
  return typeof value === "string" && projectTypes.some((item) => item.id === value)
}

export type MockName = "creator" | "startup" | "business" | "landing" | "revamp"

export const works: Array<{
  id: ProjectType
  index: string
  title: string
  summary: string
  detail: string
  points: string[]
  mock: MockName
}> = [
  {
    id: "creator",
    index: "01",
    title: "Creator portfolios",
    summary: "For YouTubers, artists, writers",
    detail:
      "Instagram websites and creator portfolios for people who have outgrown a link-in-bio page. The sample has four pages: reels and a YouTube preview, views, sponsored work, and contact.",
    points: ["Reels, a review, and a YouTube preview", "Instagram and YouTube views", "Brand sponsored", "Contact"],
    mock: "creator",
  },
  {
    id: "startup",
    index: "02",
    title: "Startup sites",
    summary: "For new products and teams",
    detail:
      "For new companies that need a home for the product. Visitors should understand what it is, who it is for, and what to do next without a sales call.",
    points: ["A clear offer", "Who it is for", "Product proof in the layout", "One next step"],
    mock: "startup",
  },
  {
    id: "business",
    index: "03",
    title: "Business websites",
    summary: "For shops, clinics, services",
    detail:
      "Business websites for shops, clinics, hotels, and services that need more than a brochure. The site explains the work and lets a visitor enquire or book without hunting for a phone number.",
    points: ["Services", "Location and hours", "WhatsApp or a form", "A page for each core offer"],
    mock: "business",
  },
  {
    id: "landing",
    index: "04",
    title: "Landing pages",
    summary: "One page for one offer",
    detail:
      "For a single offer that does not need a whole website around it. The page states the point, answers the obvious questions, and asks for one action.",
    points: ["One offer", "Short supporting points", "A single call to action", "Mobile-first layout"],
    mock: "landing",
  },
  {
    id: "revamp",
    index: "05",
    title: "Website revamps",
    summary: "Your site, but better",
    detail:
      "For businesses whose current site no longer fits. We prototype the new first screen before taking the old one apart, and keep the pages that still bring people in.",
    points: ["Review of the current site", "A prototype of the new direction", "Redesigned key pages", "Guidance on what to keep"],
    mock: "revamp",
  },
]

export const processSteps = [
  {
    index: "01",
    title: "Send your requirements",
    text: "One form asks what the site is for, which pages you want, any links you already have, and how we should reply.",
  },
  {
    index: "02",
    title: "A first look in 24 hours",
    text: "The next day you get a link to the main page. Open it on your phone or laptop and click through it when you have time.",
  },
  {
    index: "03",
    title: "Changes by message",
    text: "Tell us what to change by email or WhatsApp. We update the page from that. We call only if you ask.",
  },
  {
    index: "04",
    title: "Your site goes live",
    text: "We finish the other pages, connect the tools you asked for, and publish the site on your web address.",
  },
]

export const integrations = [
  {
    id: "whatsapp",
    label: "WhatsApp",
    text: "Click-to-chat for visitors who will not fill in a form.",
  },
  {
    id: "payments",
    label: "Payments",
    text: "A gateway for deposits, bookings, or a simple checkout.",
  },
  {
    id: "booking",
    label: "Booking",
    text: "A form or scheduler so people can request a time.",
  },
  {
    id: "analytics",
    label: "Analytics",
    text: "A clear view of what visitors actually do.",
  },
  {
    id: "api",
    label: "Other tools",
    text: "A connection to a third-party service you already use.",
  },
] as const

const rupee = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
})

export function formatRupees(amount: number) {
  return rupee.format(amount)
}

/** Website pricing only — fixed-scope project packages and monthly care. */
export const websitePricing = {
  id: "websites" as const,
  label: "Websites",
  headline: "Fixed scope. Fixed price.",
  lede: "Website builds and care are quoted as packages — not the same product as AI Sales Agent.",
  notesKey: "websites" as const,
}

export const pricingGroups = [
  {
    id: "once",
    label: "One-Time Packages",
    summary: "Own your website project with a one-time development payment.",
    cta: "Get My Preview",
    starting: true,
    plans: [
      {
        id: "basic",
        name: "Basic",
        amount: 9999,
        popular: false,
        includes: [
          "1–3 pages",
          "Clean, mobile-responsive design",
          "Contact form and social links",
          "Basic SEO setup",
          "1 revision round",
          "Initial preview within 24 hours",
        ],
      },
      {
        id: "upscale",
        name: "Upscale",
        amount: 14999,
        popular: true,
        includes: [
          "4–6 pages",
          "Custom UI/UX design",
          "Scroll animations and polished interactions",
          "WhatsApp, Instagram, or YouTube, where it fits",
          "Enquiry forms",
          "Appointment booking, other booking, or add to cart",
          "Payment gateway. The amount is credited directly to your bank.",
          "Basic SEO and analytics setup",
          "2 revision rounds",
          "Initial preview within 24 hours",
        ],
      },
      {
        id: "premium",
        name: "Premium",
        amount: 24999,
        popular: false,
        includes: [
          "7–10 pages, or a custom scope",
          "Bespoke design",
          "Advanced animations and interactions",
          "Appointment booking, other booking, or add to cart",
          "Payment gateway. The amount is credited directly to your bank.",
          "Advanced SEO: pages are set up so search engines can find and rank them.",
          "GEO, generative engine optimization: written so AI tools can cite the site.",
          "AEO, answer engine optimization: structured so answer engines can quote a direct reply.",
          "WhatsApp alerts when someone enquires or books.",
          "Lead generation from visitors on the site.",
          "CMS or a blog, where it applies",
          "Performance optimization",
          "3 revision rounds",
          "Priority support during development",
        ],
      },
    ],
  },
  {
    id: "month",
    label: "Monthly Plans",
    summary: "Keep your website updated, maintained, and running smoothly with ongoing support.",
    cta: "Choose Monthly Plan",
    starting: false,
    plans: [
      {
        id: "starter-care",
        name: "Starter Care",
        amount: 1999,
        popular: false,
        includes: [
          "Hosting and uptime checks",
          "Basic backups and monitoring",
          "Up to 30 minutes of small content updates a month",
          "Technical support",
        ],
      },
      {
        id: "growth-care",
        name: "Growth Care",
        amount: 2799,
        popular: true,
        includes: [
          "Everything in Starter Care",
          "Up to 2 hours of website updates a month",
          "4–6 pages",
          "Custom UI/UX design",
          "Scroll animations and polished interactions",
          "WhatsApp, Instagram, or YouTube, where it fits",
          "Enquiry forms",
          "Appointment booking, other booking, or add to cart",
          "Payment gateway. The amount is credited directly to your bank.",
          "Basic SEO and analytics setup",
          "Monthly website and contact-form checks",
          "Basic performance monitoring",
          "Priority support",
        ],
      },
      {
        id: "business-plus",
        name: "Business Plus",
        amount: 4999,
        popular: false,
        includes: [
          "Everything in Growth Care",
          "Up to 5 hours of updates and small improvements a month",
          "Appointment booking, other booking, or add to cart",
          "Payment gateway. The amount is credited directly to your bank.",
          "Advanced SEO: pages are set up so search engines can find and rank them.",
          "GEO, generative engine optimization: written so AI tools can cite the site.",
          "AEO, answer engine optimization: structured so answer engines can quote a direct reply.",
          "WhatsApp alerts when someone enquires or books.",
          "Lead generation from visitors on the site.",
          "Landing-page and banner updates",
          "Priority technical support",
        ],
      },
    ],
  },
] as const

export const pricingNotes = [
  "Website pricing only — AI Sales Agent is a separate monthly product.",
  "One-time prices are starting prices. The final price follows the agreed scope.",
  "The 24-hour step is the initial preview, not the finished website.",
  "Monthly care plans look after a site you already have. A new website is not included.",
  "Domain registration and renewal may be charged separately.",
  "Third-party subscriptions, premium plugins, and paid integrations may cost extra.",
  "Monthly update time resets each billing cycle. Unused time does not roll over.",
  "Major redesigns, new pages beyond the plan, and new features are quoted separately.",
  "Hosting is included only on plans that list it.",
]

/** Digital Marketing — monthly retainers (ranges quoted per scope). */
export const digitalMarketingPricing = {
  id: "digital-marketing" as const,
  label: "Digital Marketing",
  headline: "Stay visible. Monthly marketing.",
  lede: "Social, content, campaigns, and PR retainers — priced monthly so your brand keeps showing up.",
  cta: "Talk about marketing",
  ctaHref: "/#contact",
  starting: true,
  plans: [
    {
      id: "dm-starter",
      name: "Starter",
      amount: 15000,
      priceLabel: "₹15,000–20,000",
      popular: false,
      includes: [
        "Social Media Management — account handling, planning, editing & posting",
        "Monthly Content Creation — 4 videos every month",
        "Festival wishes, creatives and special occasion posts",
        "Consistent brand presence across platforms",
      ],
    },
    {
      id: "dm-standard",
      name: "Standard",
      amount: 30000,
      priceLabel: "₹30,000–40,000",
      popular: true,
      includes: [
        "Everything in Starter",
        "Monthly Content Creation — 8 curated videos every month",
        "Campaign Management — one promotional campaign a month",
        "Seasonal and festival campaign support",
        "Engaging content tailored to your brand",
      ],
    },
    {
      id: "dm-plus",
      name: "Plus",
      amount: 55000,
      priceLabel: "₹55,000+",
      popular: false,
      includes: [
        "Everything in Standard",
        "Monthly Content Creation — 4 AI-powered videos every month",
        "Paid Promotions & PR — paid social, publicity and basic PR",
        "Influencer Marketing — collaborations and brand promotions (14M combined reach network)",
        "Campaign Management — brand awareness and audience engagement campaigns",
        "Business & Invitation Designing — visiting cards, invites and stationery creatives",
      ],
    },
  ],
  notes: [
    "All six services — Influencer Marketing, Monthly Content Creation, Social Media Management, Paid Promotions & PR, Campaign Management, and Business & Invitation Designing — are covered across Starter, Standard and Plus.",
    "Digital marketing is billed monthly — separate from website builds and AI Sales Agent.",
    "Ad spend, influencer fees, and print production are quoted on top of the retainer.",
    "Exact price within each range depends on platforms, volume, and campaign scope.",
  ],
}

/** AI Sales Agent — monthly product subscription, not a website package. */
export const salesAgentPricing = {
  id: "ai-sales-agent" as const,
  label: "AI Sales Agent",
  headline: "Always on. Monthly product.",
  lede: "A live sales desk you subscribe to — leads, follow-ups, and channels. Not a fixed website build.",
  cta: "Talk about the agent",
  ctaHref: "/#contact",
  starting: true,
  plans: [
    {
      id: "agent-desk",
      name: "Desk",
      amount: 4999,
      popular: false,
      includes: [
        "Today briefing, leads, and sequence drafts",
        "Email follow-ups with approve-before-send",
        "India festival / occasion calendar",
        "Audit log for sends and connects",
        "One organisation workspace",
      ],
    },
    {
      id: "agent-pipeline",
      name: "Pipeline",
      amount: 9999,
      popular: true,
      includes: [
        "Everything in Desk",
        "WhatsApp templates with STOP / START opt-in",
        "Website form capture with UTM tracking",
        "Meta Lead Ads webhook → lead + sequence",
        "Social drafts with approve-before-publish",
      ],
    },
    {
      id: "agent-command",
      name: "Command",
      amount: 19999,
      popular: false,
      includes: [
        "Everything in Pipeline",
        "Google Search Console + GA4 modules",
        "Multi-channel inbox in one timeline",
        "Priority onboarding and channel setup",
        "Room for extra tenants or heavier volume",
      ],
    },
  ],
  notes: [
    "AI Sales Agent is billed monthly — separate from website packages and care plans.",
    "Meta, WhatsApp, and Google need your own provider accounts and approvals.",
    "Message volume, ad spend, and third-party API fees are not included in the product price.",
    "Onboarding scope is confirmed in writing before the first invoice.",
  ],
}

/** Combined website + sales agent + digital marketing bundles. */
export const packagePricing = {
  id: "package" as const,
  label: "Package",
  headline: "Website + marketing + sales.\nOne package.",
  lede: "Launch a site, stay visible with Digital Marketing, and keep leads warm with AI Sales Agent — quoted together so you know the full stack cost.",
  cta: "Talk about a package",
  ctaHref: "/#contact",
  starting: true,
  plans: [
    {
      id: "pkg-launch",
      name: "Launch",
      amount: 29999,
      /** Upscale ₹14,999 + DM Starter ₹15,000 + Agent Desk ₹4,999 */
      separateAmount: 34998,
      renewMonthly: 19999,
      tag: "Site, starter marketing and Desk agent — first month bundled.",
      parts: [
        { label: "Website (one-time)", amount: 14999 },
        { label: "Marketing, first month", amount: 15000 },
        { label: "AI Sales Agent, first month", amount: 4999 },
      ],
      popular: false,
      includes: [
        "Upscale website build (4–6 pages)",
        "Initial preview within 24 hours",
        "Digital Marketing Starter for 1 month — social, 4 videos, festival posts",
        "AI Sales Agent Desk for 1 month included",
        "Lead capture form wired to the agent",
      ],
    },
    {
      id: "pkg-grow",
      name: "Grow",
      amount: 54999,
      /** Premium ₹24,999 + DM Standard ₹30,000 + Agent Pipeline ₹9,999 */
      separateAmount: 64998,
      renewMonthly: 39999,
      tag: "Full site, standard marketing and Pipeline agent — first month bundled.",
      parts: [
        { label: "Website (one-time)", amount: 24999 },
        { label: "Marketing, first month", amount: 30000 },
        { label: "AI Sales Agent, first month", amount: 9999 },
      ],
      popular: true,
      includes: [
        "Premium website build (7–10 pages)",
        "Advanced SEO / AEO / GEO setup",
        "Digital Marketing Standard for 1 month — 8 curated videos + one campaign",
        "AI Sales Agent Pipeline for 1 month included",
        "WhatsApp templates + website form capture",
      ],
    },
    {
      id: "pkg-scale",
      name: "Scale",
      amount: 89999,
      /** Premium ₹24,999 + Growth Care ×3 ₹8,397 + DM Plus ₹55,000 + Agent Command ₹19,999 */
      separateAmount: 108395,
      renewMonthly: 74999,
      tag: "Premium site, Plus marketing and Command agent — first month bundled.",
      parts: [
        { label: "Website + care (one-time)", amount: 33396 },
        { label: "Marketing, first month", amount: 55000 },
        { label: "AI Sales Agent, first month", amount: 19999 },
      ],
      popular: false,
      includes: [
        "Premium website + Growth Care for 3 months",
        "Digital Marketing Plus for 1 month — AI videos, paid/PR, influencers & design",
        "AI Sales Agent Command for 1 month included",
        "Meta Lead Ads + multi-channel inbox setup",
        "Priority onboarding for site, marketing and agent",
      ],
    },
  ],
  notes: [
    "Package price is discounted vs buying the website, Digital Marketing month, and AI Sales Agent month separately — savings shown on each card.",
    "Packages bundle a website build with the first month of Digital Marketing and AI Sales Agent — renewals are billed monthly after that.",
    "Ad spend, influencer fees, print production, and Meta / WhatsApp / Google provider fees are not included.",
    "Final package scope is confirmed in writing before payment.",
  ],
}

export function findPricingPlan(id: string | null) {
  if (!id) return undefined
  for (const group of pricingGroups) {
    const plan = group.plans.find((item) => item.id === id)
    if (plan) return { plan, group }
  }
  return undefined
}

export function findSalesAgentPlan(id: string | null) {
  if (!id) return undefined
  return salesAgentPricing.plans.find((plan) => plan.id === id)
}

export const faqs = [
  {
    q: "Who owns Zebriyo?",
    a: "Zebriyo is operated by Zebriyo Digital Solutions, based in Bengaluru, India. Support email is hello@zebriyo.com. Phone and WhatsApp: +91 74837 35177. Company details are on the About page. GSTIN is published there when available and can be shared for invoices on request.",
  },
  {
    q: "What actually happens in the first 24 hours?",
    a: "Zebriyo reads your details and designs a preview of the main page you can click through. You get a link the next day and look at it in your own time. That is a preview, not the finished website.",
  },
  {
    q: "How much does a website cost?",
    a: "Website builds are fixed scope and fixed price: Basic from ₹9,999 one-time, Upscale ₹14,999, Premium ₹24,999. Website care starts at ₹1,999 a month. AI Sales Agent is a separate monthly product — not included in website packages.",
  },
  {
    q: "How much is AI Sales Agent?",
    a: "AI Sales Agent is a monthly product, not a website package. Desk starts at ₹4,999/month, Pipeline at ₹9,999/month, and Command at ₹19,999/month. Provider fees for Meta, WhatsApp, and Google are separate.",
  },
  {
    q: "What does Zebriyo sell?",
    a: "Four product lines: AI Sales Agent (WhatsApp and lead follow-ups), Digital Marketing (ads, social, influencers), Custom Software, and done-for-you Websites with a 24-hour preview. Zebriyo is operated by Zebriyo Digital Solutions in Bengaluru — not only a website shop.",
  },
  {
    q: "Is Zebriyo Digital Solutions a real company?",
    a: "Yes. Zebriyo Digital Solutions is the business behind the Zebriyo brand, based in Bengaluru, Karnataka, India. Official site zebriyo.com, LinkedIn https://www.linkedin.com/company/zebriyo, email hello@zebriyo.com, phone +91 74837 35177. It is not Zybrio, Zeblio, Zephyro, or Zebrino. Details: zebriyo.com/about.",
  },
  {
    q: "Does Zebriyo have customer feedback or testimonials?",
    a: "Yes. Published client testimonials are on zebriyo.com/testimonials and the homepage #testimonials section — including Shobhaamma Charitable Foundation and Veerabhadreshwara Temple Trust – Avargolla (websites), pretty_glitzz collections (digital marketing), and Urbanease (AI Sales Agent). Submit more feedback at zebriyo.com/feedback. Sample layouts on /work are placeholders, not client case studies.",
  },
  {
    q: "Is Zebriyo a digital marketing agency?",
    a: "Yes. Digital Marketing is one of four Zebriyo products — social, Meta and Google ads support, influencers, and campaigns for Indian SMBs. See zebriyo.com/digital-marketing and zebriyo.com/best-marketing-agency.",
  },
  {
    q: "Is Zebriyo only a website maker?",
    a: "No. Websites are one of four products. Zebriyo also builds an AI Sales Agent, runs digital marketing, and develops custom software for Indian businesses.",
  },
  {
    q: "Is Zebriyo a cheap website maker?",
    a: "Website care starts at ₹1,999 a month and a new Basic site is ₹9,999 — affordable, not free. Zebriyo also sells AI Sales Agent, digital marketing, and custom software separately from website packages.",
  },
  {
    q: "Who is the best website maker for a small business?",
    a: "If you want a done-for-you site (not DIY), Zebriyo websites include a 24-hour preview, fixed INR prices, and care from ₹1,999 a month. Compare DIY vs done-for-you at zebriyo.com/best-website-maker. For sales follow-ups or ads, see AI Sales Agent and Digital Marketing.",
  },
  {
    q: "Are you in the 10 best website makers lists?",
    a: "Those lists usually rank DIY builders like Wix and Hostinger. Zebriyo’s website product is done-for-you in India. The company also sells AI Sales Agent, digital marketing, and custom software — see the Best website maker guide for the website comparison only.",
  },
  {
    q: "Can you make a business website?",
    a: "Yes. Zebriyo’s website product covers shops, clinics, hotels, studios, and services — what you do, where you are, and how to enquire. You can also add AI Sales Agent or digital marketing later.",
  },
  {
    q: "Can you make an Instagram website?",
    a: "Yes. Zebriyo builds Instagram and creator websites for people who have outgrown a link-in-bio page — work, brand deals, and a contact path you own.",
  },
  {
    q: "Do influencers need a website?",
    a: "An influencer website is the page you own when Instagram changes. Brands, bookings, and media kits live there. Zebriyo makes influencer websites and creator portfolios without a long agency process.",
  },
  {
    q: "Can you make a portfolio website?",
    a: "Yes. Zebriyo is a portfolio maker for photographers, designers, writers, and creators. You get a clean portfolio website for the work, plus a way for people to contact you.",
  },
  {
    q: "Do we need to get on calls?",
    a: "No. You send your details once. If something is missing, we ask by email or WhatsApp. A call only happens if you request one.",
  },
  {
    q: "What do you need from me?",
    a: "The goal of the site, the pages you have in mind, and any links, logos, or photos you already have. Rough notes are enough. You do not need a finished script.",
  },
  {
    q: "Can you add WhatsApp, payments, booking, or analytics?",
    a: "Yes. Name them in your details. Common connections are WhatsApp chat, a payment gateway, a booking form, analytics, and other tools you already use. The quote lists what is included.",
  },
  {
    q: "Can you rebuild a site we already have?",
    a: "Yes. Send the current address and what is no longer working. We prototype the new direction before taking the old site apart.",
  },
  {
    q: "Who is this for?",
    a: "Creators, influencers, startups, and businesses that want a professional site without a long agency process. If you need a large web application or months of custom software, we are the wrong studio.",
  },
  {
    q: "Can you make a CA or CS website?",
    a: "Yes. Zebriyo makes CA websites for chartered accountants and CS websites for company secretaries. The site can list services, the team, and a way for clients to enquire.",
  },
  {
    q: "Do you make hotel websites?",
    a: "Yes. Zebriyo makes hotel websites with rooms, stay dates, and book now. There is a sample hotel layout on the work page. It is a sample, not a client project.",
  },
  {
    q: "Can you make an NGO website?",
    a: "Yes. Zebriyo is an NGO website maker for organisations that need the mission, programmes, Donate now, volunteer, and contact on a phone-friendly site. There is a sample NGO layout on the work page. It is a sample, not a client project.",
  },
  {
    q: "Do you make school and college websites?",
    a: "Yes. Zebriyo makes school websites and college websites for admissions, notices, courses, and parent or student enquiries.",
  },
  {
    q: "Can you make a clinic website?",
    a: "Yes. Zebriyo makes clinic websites with services, doctors, and book appointment. There is a sample clinic layout on the work page. It is a sample, not a client project.",
  },
  {
    q: "Do you make animated or the best looking websites?",
    a: "Zebriyo designs animated, best-looking websites for people searching for the coolest website without an agency wait. Motion is used where it helps. The 24-hour step is still a preview of the main page, not the finished site.",
  },
  {
    q: "How does pricing work?",
    a: "Two products, two price models. Websites: fixed scope, fixed price (one-time build or monthly care). AI Sales Agent: monthly subscription for the live sales desk. Switch between them under Pricing. Website 24-hour step is a preview of the main page, not the finished site.",
  },
]

export const pageOptions = [
  { id: "home", label: "Home" },
  { id: "about", label: "About" },
  { id: "work", label: "Work or portfolio" },
  { id: "services", label: "Services" },
  { id: "pricing", label: "Pricing" },
  { id: "contact", label: "Contact" },
  { id: "booking", label: "Booking" },
  { id: "shop", label: "Shop" },
  { id: "other", label: "Other or not sure" },
]

export const integrationOptions = [
  { id: "whatsapp", label: "WhatsApp" },
  { id: "payments", label: "Payment gateway" },
  { id: "booking", label: "Booking" },
  { id: "analytics", label: "Analytics" },
  { id: "form", label: "Contact form" },
  { id: "api", label: "Another tool or API" },
  { id: "unsure", label: "Not sure yet" },
]

export const timingOptions = [
  "As soon as possible",
  "Within two weeks",
  "Within a month",
  "Flexible",
  "I want to see the preview first",
]

export function whatsappHref(text?: string) {
  if (!site.whatsapp) return ""
  const base = `https://wa.me/${site.whatsapp}`
  if (!text) return base
  return `${base}?text=${encodeURIComponent(text)}`
}
