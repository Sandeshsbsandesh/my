import { getActiveWorkspaceId } from "./workspaces"

export type BrandKit = {
  brandName: string
  logoUrl: string
  primaryColor: string
  secondaryColor: string
  fontHeading: string
  fontBody: string
  tone: string
  audience: string
  objectives: string
  instagram: string
  facebook: string
  youtube: string
  linkedin: string
}

export type ContentItem = {
  id: string
  title: string
  kind: "video" | "ai-video" | "reel" | "caption"
  status: "requested" | "in_progress" | "review" | "approved" | "delivered"
  dueDate: string
  notes: string
}

export type ScheduledPost = {
  id: string
  platform: "instagram" | "facebook" | "youtube" | "linkedin"
  caption: string
  scheduledAt: string
  status: "draft" | "scheduled" | "posted"
  festival?: string
}

export type Influencer = {
  id: string
  name: string
  niche: string
  platform: string
  city: string
  price: number
  reach: string
  engagement: string
}

export type Booking = {
  id: string
  influencerId: string
  influencerName: string
  brief: string
  status: "requested" | "booked" | "content_review" | "paid" | "done"
}

export type DesignOrder = {
  id: string
  template: string
  qty: number
  status: "draft" | "printing" | "shipped" | "delivered"
  tracking?: string
}

export type Boost = {
  id: string
  postTitle: string
  budget: number
  audience: string
  status: "active" | "ended"
  results: string
}

export type Campaign = {
  id: string
  name: string
  template: string
  budget: number
  status: "planned" | "live" | "done"
  roi?: string
}

export type ApprovalItem = {
  id: string
  module: string
  title: string
  status: "pending" | "approved" | "changes"
  comment: string
}

export type CreatorsState = {
  brandKit: BrandKit
  content: ContentItem[]
  posts: ScheduledPost[]
  bookings: Booking[]
  designs: DesignOrder[]
  boosts: Boost[]
  campaigns: Campaign[]
  approvals: ApprovalItem[]
  connected: Record<string, boolean>
  quotas: {
    videos: { used: number; total: number }
    aiVideos: { used: number; total: number }
    boosts: { used: number; total: number }
    printOrders: { used: number; total: number }
  }
}

const defaultBrand: BrandKit = {
  brandName: "",
  logoUrl: "",
  primaryColor: "#f04420",
  secondaryColor: "#1c1f2a",
  fontHeading: "Bricolage Grotesque",
  fontBody: "DM Sans",
  tone: "Warm, clear, confident",
  audience: "",
  objectives: "",
  instagram: "",
  facebook: "",
  youtube: "",
  linkedin: "",
}

export const DEMO_INFLUENCERS: Influencer[] = [
  { id: "i1", name: "Aisha Reels", niche: "Lifestyle", platform: "Instagram", city: "Bengaluru", price: 25000, reach: "420K", engagement: "4.8%" },
  { id: "i2", name: "FitWithKarthik", niche: "Fitness", platform: "YouTube", city: "Chennai", price: 40000, reach: "180K", engagement: "6.1%" },
  { id: "i3", name: "Priya Eats", niche: "Food", platform: "Instagram", city: "Mumbai", price: 18000, reach: "310K", engagement: "5.2%" },
  { id: "i4", name: "TechTara", niche: "Gadgets", platform: "YouTube", city: "Hyderabad", price: 55000, reach: "1.2M", engagement: "3.9%" },
  { id: "i5", name: "Studio Neha", niche: "Beauty", platform: "Instagram", city: "Delhi", price: 32000, reach: "510K", engagement: "4.1%" },
  { id: "i6", name: "LocalLens Raj", niche: "Travel", platform: "Instagram", city: "Bengaluru", price: 22000, reach: "260K", engagement: "5.7%" },
]

export const DESIGN_TEMPLATES = [
  "Visiting card — classic",
  "Visiting card — bold",
  "Wedding invitation",
  "Corporate invite",
  "Letterhead",
  "Festival poster",
]

export const CAMPAIGN_TEMPLATES = ["Diwali", "Ugadi", "Eid", "Christmas", "New Year", "Product launch"]

export const FESTIVALS = [
  { date: "2026-03-19", name: "Ugadi" },
  { date: "2026-03-21", name: "Holi" },
  { date: "2026-03-31", name: "Eid ul-Fitr" },
  { date: "2026-10-20", name: "Diwali" },
  { date: "2026-12-25", name: "Christmas" },
  { date: "2027-01-01", name: "New Year" },
]

function storageKey() {
  const ws = getActiveWorkspaceId() || "default"
  return `zebriyo-creators:${ws}`
}

function defaultState(): CreatorsState {
  return {
    brandKit: { ...defaultBrand },
    content: [
      { id: "c1", title: "Brand intro reel", kind: "video", status: "delivered", dueDate: "2026-03-10", notes: "15s vertical" },
      { id: "c2", title: "Product demo AI cut", kind: "ai-video", status: "review", dueDate: "2026-03-14", notes: "Use brand kit colours" },
      { id: "c3", title: "Festival wish — Holi", kind: "reel", status: "in_progress", dueDate: "2026-03-18", notes: "" },
      { id: "c4", title: "Caption pack — March", kind: "caption", status: "requested", dueDate: "2026-03-20", notes: "8 posts" },
      { id: "c5", title: "Customer story", kind: "video", status: "delivered", dueDate: "2026-03-05", notes: "" },
    ],
    posts: [
      { id: "p1", platform: "instagram", caption: "New week, new wins ✨", scheduledAt: "2026-03-12T10:00", status: "scheduled" },
      { id: "p2", platform: "facebook", caption: "Meet the team behind the craft.", scheduledAt: "2026-03-13T11:00", status: "draft" },
    ],
    bookings: [],
    designs: [],
    boosts: [],
    campaigns: [
      { id: "cp1", name: "Ugadi launch", template: "Ugadi", budget: 50000, status: "planned" },
    ],
    approvals: [
      { id: "a1", module: "Content Studio", title: "Product demo AI cut", status: "pending", comment: "" },
      { id: "a2", module: "Publisher", title: "Holi festival wish draft", status: "pending", comment: "" },
    ],
    connected: { instagram: false, facebook: false, youtube: false, linkedin: false },
    quotas: {
      videos: { used: 5, total: 8 },
      aiVideos: { used: 2, total: 4 },
      boosts: { used: 1, total: 5 },
      printOrders: { used: 0, total: 10 },
    },
  }
}

export function loadCreatorsState(): CreatorsState {
  try {
    const raw = localStorage.getItem(storageKey())
    if (!raw) return defaultState()
    const parsed = JSON.parse(raw) as Partial<CreatorsState>
    const base = defaultState()
    return {
      ...base,
      ...parsed,
      brandKit: { ...base.brandKit, ...(parsed.brandKit || {}) },
      quotas: { ...base.quotas, ...(parsed.quotas || {}) },
      connected: { ...base.connected, ...(parsed.connected || {}) },
      content: parsed.content || base.content,
      posts: parsed.posts || base.posts,
      bookings: parsed.bookings || base.bookings,
      designs: parsed.designs || base.designs,
      boosts: parsed.boosts || base.boosts,
      campaigns: parsed.campaigns || base.campaigns,
      approvals: parsed.approvals || base.approvals,
    }
  } catch {
    return defaultState()
  }
}

export function saveCreatorsState(state: CreatorsState) {
  try {
    localStorage.setItem(storageKey(), JSON.stringify(state))
  } catch {
    /* ignore */
  }
}

export function uid(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`
}
