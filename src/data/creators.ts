export type CreatorsModuleId =
  | "overview"
  | "brand-kit"
  | "influencer-hub"
  | "content-studio"
  | "publisher"
  | "boost-pr"
  | "campaign-planner"
  | "design-print"
  | "analytics"
  | "approvals"
  | "usage"

export type CreatorsModule = {
  id: CreatorsModuleId
  title: string
  short: string
  service?: string
  path: string
  group: "modules" | "shared"
  phase: number
  features: string[]
}

/** Modules mapped to Digital Marketing services + shared tools. */
export const creatorsModules: CreatorsModule[] = [
  {
    id: "influencer-hub",
    title: "Influencer Hub",
    short: "Find, book, approve, report",
    service: "Influencer Marketing",
    path: "/creators/influencer-hub",
    group: "modules",
    phase: 5,
    features: [
      "Searchable creator directory from your 14M-reach network, filtered by niche, platform, city and price",
      "Campaign brief builder, booking requests, content approval, and payment status",
      "Post-campaign report with reach, views, and engagement per influencer",
    ],
  },
  {
    id: "content-studio",
    title: "Content Studio",
    short: "Calendar, AI, asset library",
    service: "Monthly Content Creation",
    path: "/creators/content-studio",
    group: "modules",
    phase: 2,
    features: [
      'Monthly calendar with a quota tracker, e.g. "5 of 8 videos delivered, 2 of 4 AI videos delivered"',
      "AI video, reel, caption, and script generator that pulls from the brand kit",
      "Asset library plus a request, review, comment, and approve flow for videos",
    ],
  },
  {
    id: "publisher",
    title: "Publisher",
    short: "Calendar & publishing queue",
    service: "Social Media Management",
    path: "/creators/publisher",
    group: "modules",
    phase: 3,
    features: [
      "Monthly and weekly calendar of planned posts across platforms",
      "Publishing queue: Draft, Pending Approval, Approved, Scheduled, Publishing, Published, Failed",
      "Schedule from Content Studio approved creatives",
      "Publish now (simulated connectors) with status tracking",
    ],
  },
  {
    id: "boost-pr",
    title: "Boost & PR",
    short: "Paid ads & media PR",
    service: "Paid Promotions & PR",
    path: "/creators/boost-pr",
    group: "modules",
    phase: 6,
    features: [
      "Facebook, Instagram, Google, and LinkedIn ads with budgets, targeting, and creatives",
      "Launch flow: connect account, validate, create campaign, store external IDs, refresh metrics",
      "PR: media contacts, press releases, distribution, outreach, and coverage reports",
      "Metrics: impressions, reach, clicks, CPC, CPM, CTR, conversions, spend, ROAS",
    ],
  },
  {
    id: "campaign-planner",
    title: "Campaign Planner",
    short: "Central campaign hub",
    service: "Campaign Management",
    path: "/creators/campaign-planner",
    group: "modules",
    phase: 6,
    features: [
      "Dashboard: total, active, upcoming, completed, budgets, pending tasks, performance",
      "Create campaigns with brand, objective, platforms, dates, budget, audience, team",
      "Auto-generated activities: strategy, content, influencers, publishing, paid, reporting",
      "Parent Campaign ID links content, collabs, posts, ads, and PR across modules",
    ],
  },
  {
    id: "design-print",
    title: "Design & Print",
    short: "Offline creatives & print",
    service: "Business & Invitation Designing",
    path: "/creators/design-print",
    group: "modules",
    phase: 4,
    features: [
      "Visiting cards, brochures, flyers, posters, banners, invitations, stationery, packaging",
      "Design projects with versioned artwork and client approvals",
      "Separate print orders: vendor, qty, paper, size, finishing, cost, delivery, status",
      "Workflow from request → design → approve → print → vendor → QC → dispatch → delivery",
    ],
  },
  {
    id: "brand-kit",
    title: "Brand / Client Setup",
    short: "Profile, audience, objectives",
    path: "/creators/brand-kit",
    group: "shared",
    phase: 1,
    features: [
      "Brand profile, social accounts, audience, and objectives",
      "Logo, colours, fonts, and tone of voice — used by every module",
    ],
  },
  {
    id: "usage",
    title: "Plan usage",
    short: "Package vs delivered",
    path: "/creators/usage",
    group: "shared",
    phase: 1,
    features: [
      "Shows what the client's package includes and what has been used",
      "Quota meters for videos, AI videos, boosts, and print orders",
    ],
  },
  {
    id: "analytics",
    title: "Performance & Reports",
    short: "Reach, engagement, ROI",
    path: "/creators/analytics",
    group: "shared",
    phase: 6,
    features: [
      "Reach, engagement, conversions and ROI in one view",
      "Rollups across posts, ads, influencers, and campaigns",
    ],
  },
  {
    id: "approvals",
    title: "Approvals",
    short: "Review without WhatsApp",
    path: "/creators/approvals",
    group: "shared",
    phase: 4,
    features: [
      "Approvals and comments on creatives, captions, and influencer posts",
      "Keeps client feedback in one place — no WhatsApp back-and-forth",
    ],
  },
]

/** Lifecycle shown on overview — matches Creators digital marketing workflow. */
export const creatorsLifecycle: Array<{
  id: string
  title: string
  detail: string
  tone: "sky" | "rose" | "amber" | "mint" | "lilac" | "blue"
  links: Array<{ label: string; path: string }>
}> = [
  {
    id: "setup",
    title: "Brand / Client Setup",
    detail: "Brand profile, social accounts, audience, objectives.",
    tone: "sky",
    links: [{ label: "Brand kit", path: "/creators/brand-kit" }],
  },
  {
    id: "plan",
    title: "Plan & discover",
    detail: "Creator discovery and campaign strategy in parallel.",
    tone: "rose",
    links: [
      { label: "Influencer Hub", path: "/creators/influencer-hub" },
      { label: "Campaign Planner", path: "/creators/campaign-planner" },
    ],
  },
  {
    id: "create",
    title: "Content Studio",
    detail: "Content creation, copywriting and creative assets.",
    tone: "amber",
    links: [{ label: "Content Studio", path: "/creators/content-studio" }],
  },
  {
    id: "publish",
    title: "Publisher",
    detail: "Approval, calendar, publishing and scheduling.",
    tone: "mint",
    links: [
      { label: "Publisher", path: "/creators/publisher" },
      { label: "Approvals", path: "/creators/approvals" },
    ],
  },
  {
    id: "amplify",
    title: "Boost & PR",
    detail: "Paid advertising, promotions and PR distribution.",
    tone: "lilac",
    links: [{ label: "Boost & PR", path: "/creators/boost-pr" }],
  },
  {
    id: "measure",
    title: "Performance & Reports",
    detail: "Reach, engagement, conversions and ROI.",
    tone: "blue",
    links: [{ label: "Reports", path: "/creators/analytics" }],
  },
]

export const creatorsBuildOrder = [
  "Brand / Client Setup",
  "Influencer Hub + Campaign Planner",
  "Content Studio",
  "Publisher (+ Approvals)",
  "Boost & PR",
  "Performance & Reports",
] as const

export function getCreatorsModule(id: string | undefined) {
  return creatorsModules.find((m) => m.id === id) || null
}

export function creatorsPathModule(pathname: string): CreatorsModuleId {
  if (!pathname.startsWith("/creators")) return "overview"
  const slug = pathname.replace(/^\/creators\/?/, "").split("/")[0]
  if (!slug) return "overview"
  return (getCreatorsModule(slug)?.id || "overview") as CreatorsModuleId
}
