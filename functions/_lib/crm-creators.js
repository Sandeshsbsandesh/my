import { sqlClient } from "./crm-db.js"
import { ensureTenant } from "./crm-service.js"
import { setContentApproval } from "./crm-content.js"
import { setDesignApproval } from "./crm-design-print.js"
import { setPublishStatus } from "./crm-publisher.js"

const DEFAULT_ORG = "goodkarma"

const EMPTY_BRAND = {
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
  videosTotal: 8,
  aiVideosTotal: 4,
  boostsTotal: 5,
  printOrdersTotal: 10,
}

function mapBrand(row) {
  if (!row) return { ...EMPTY_BRAND, id: null }
  return {
    id: row.id,
    brandName: row.brand_name || "",
    logoUrl: row.logo_url || "",
    primaryColor: row.primary_color || "#f04420",
    secondaryColor: row.secondary_color || "#1c1f2a",
    fontHeading: row.font_heading || "Bricolage Grotesque",
    fontBody: row.font_body || "DM Sans",
    tone: row.tone || "",
    audience: row.audience || "",
    objectives: row.objectives || "",
    instagram: row.instagram || "",
    facebook: row.facebook || "",
    youtube: row.youtube || "",
    linkedin: row.linkedin || "",
    videosTotal: Number(row.videos_total) || 8,
    aiVideosTotal: Number(row.ai_videos_total) || 4,
    boostsTotal: Number(row.boosts_total) || 5,
    printOrdersTotal: Number(row.print_orders_total) || 10,
    updatedAt: row.updated_at,
  }
}

async function ensureBrandRow(sql, orgId) {
  const existing = await sql`
    select * from brand_kits where organization_id = ${orgId} limit 1
  `
  if (existing[0]) return existing[0]
  const rows = await sql`
    insert into brand_kits (organization_id) values (${orgId})
    on conflict (organization_id) do nothing
    returning *
  `
  if (rows[0]) return rows[0]
  const again = await sql`select * from brand_kits where organization_id = ${orgId} limit 1`
  return again[0]
}

export async function getBrandKit(env = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const row = await ensureBrandRow(sql, org.id)
  return { brandKit: mapBrand(row) }
}

export async function saveBrandKit(env = {}, payload = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  await ensureBrandRow(sql, org.id)

  const rows = await sql`
    update brand_kits set
      brand_name = ${String(payload.brandName ?? payload.brand_name ?? "").trim()},
      logo_url = ${String(payload.logoUrl ?? payload.logo_url ?? "").trim() || null},
      primary_color = ${String(payload.primaryColor ?? payload.primary_color ?? "#f04420")},
      secondary_color = ${String(payload.secondaryColor ?? payload.secondary_color ?? "#1c1f2a")},
      font_heading = ${String(payload.fontHeading ?? payload.font_heading ?? "Bricolage Grotesque")},
      font_body = ${String(payload.fontBody ?? payload.font_body ?? "DM Sans")},
      tone = ${String(payload.tone ?? "")},
      audience = ${String(payload.audience ?? "")},
      objectives = ${String(payload.objectives ?? "")},
      instagram = ${String(payload.instagram ?? "")},
      facebook = ${String(payload.facebook ?? "")},
      youtube = ${String(payload.youtube ?? "")},
      linkedin = ${String(payload.linkedin ?? "")},
      videos_total = ${Number(payload.videosTotal ?? payload.videos_total) || 8},
      ai_videos_total = ${Number(payload.aiVideosTotal ?? payload.ai_videos_total) || 4},
      boosts_total = ${Number(payload.boostsTotal ?? payload.boosts_total) || 5},
      print_orders_total = ${Number(payload.printOrdersTotal ?? payload.print_orders_total) || 10},
      updated_at = now()
    where organization_id = ${org.id}
    returning *
  `
  return { brandKit: mapBrand(rows[0]) }
}

export async function getCreatorsWorkspaceOverview(env = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const brandRow = await ensureBrandRow(sql, org.id)
  const brand = mapBrand(brandRow)

  const [counts] = await sql`
    select
      (select count(*)::int from content_items where organization_id = ${org.id} and content_type in ('reel','social_post','carousel','story')) as content_pieces,
      (select count(*)::int from content_items where organization_id = ${org.id} and content_type = 'reel') as reels,
      (select count(*)::int from content_items where organization_id = ${org.id} and approval_status = 'pending_approval') as content_pending,
      (select count(*)::int from content_items where organization_id = ${org.id}) as content_total,
      (select count(*)::int from publish_queue where organization_id = ${org.id}) as posts_total,
      (select count(*)::int from publish_queue where organization_id = ${org.id} and status = 'published') as posts_published,
      (select count(*)::int from publish_queue where organization_id = ${org.id} and status = 'pending_approval') as posts_pending,
      (select count(*)::int from publish_queue where organization_id = ${org.id} and status = 'scheduled') as posts_scheduled,
      (select count(*)::int from boost_campaigns where organization_id = ${org.id}) as boosts_used,
      (select count(*)::int from boost_campaigns where organization_id = ${org.id} and status = 'live') as boosts_live,
      (select coalesce(sum(impressions),0)::int from boost_campaigns where organization_id = ${org.id}) as ad_impressions,
      (select coalesce(sum(clicks),0)::int from boost_campaigns where organization_id = ${org.id}) as ad_clicks,
      (select coalesce(sum(spend_inr),0)::float from boost_campaigns where organization_id = ${org.id}) as ad_spend,
      (select count(*)::int from marketing_campaigns where organization_id = ${org.id} and status = 'active') as campaigns_active,
      (select count(*)::int from marketing_campaigns where organization_id = ${org.id} and status <> 'archived') as campaigns_total,
      (select coalesce(sum(reach),0)::int from marketing_campaigns where organization_id = ${org.id}) as campaign_reach,
      (select coalesce(sum(engagement),0)::int from marketing_campaigns where organization_id = ${org.id}) as campaign_engagement,
      (select coalesce(sum(conversions),0)::int from marketing_campaigns where organization_id = ${org.id}) as campaign_conversions,
      (select count(*)::int from influencers where organization_id = ${org.id} and status <> 'archived') as influencers,
      (select count(*)::int from influencer_collaborations where organization_id = ${org.id}) as collaborations,
      (select count(*)::int from design_projects where organization_id = ${org.id} and approval_status <> 'archived') as designs,
      (select count(*)::int from design_projects where organization_id = ${org.id} and approval_status = 'pending_approval') as designs_pending,
      (select count(*)::int from print_orders where organization_id = ${org.id} and order_status <> 'cancelled') as print_orders_used,
      (select count(*)::int from print_orders where organization_id = ${org.id} and order_status = 'delivered') as print_delivered,
      (select count(*)::int from pr_coverage where organization_id = ${org.id}) as pr_coverage
  `

  const videosUsed = counts?.reels || 0
  const aiVideosUsed = Math.min(
    brand.aiVideosTotal,
    Math.floor((counts?.content_pieces || 0) * 0.25),
  )

  return {
    brandKit: brand,
    usage: {
      videos: { used: videosUsed, total: brand.videosTotal },
      aiVideos: { used: aiVideosUsed, total: brand.aiVideosTotal },
      boosts: { used: counts?.boosts_used || 0, total: brand.boostsTotal },
      printOrders: { used: counts?.print_orders_used || 0, total: brand.printOrdersTotal },
    },
    analytics: {
      contentTotal: counts?.content_total || 0,
      contentPending: counts?.content_pending || 0,
      postsTotal: counts?.posts_total || 0,
      postsPublished: counts?.posts_published || 0,
      postsScheduled: counts?.posts_scheduled || 0,
      boostsLive: counts?.boosts_live || 0,
      adImpressions: counts?.ad_impressions || 0,
      adClicks: counts?.ad_clicks || 0,
      adSpend: Number(counts?.ad_spend) || 0,
      campaignsActive: counts?.campaigns_active || 0,
      campaignsTotal: counts?.campaigns_total || 0,
      campaignReach: counts?.campaign_reach || 0,
      campaignEngagement: counts?.campaign_engagement || 0,
      campaignConversions: counts?.campaign_conversions || 0,
      influencers: counts?.influencers || 0,
      collaborations: counts?.collaborations || 0,
      designs: counts?.designs || 0,
      designsPending: counts?.designs_pending || 0,
      printDelivered: counts?.print_delivered || 0,
      prCoverage: counts?.pr_coverage || 0,
      pendingApprovals:
        (counts?.content_pending || 0) +
        (counts?.posts_pending || 0) +
        (counts?.designs_pending || 0),
    },
  }
}

export async function listCreatorsApprovals(env = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const items = []

  const content = await sql`
    select id, title, approval_status, content_type, updated_at
    from content_items
    where organization_id = ${org.id}
      and approval_status in ('pending_approval', 'changes_requested')
    order by updated_at desc
    limit 100
  `
  for (const row of content) {
    items.push({
      id: row.id,
      source: "content",
      module: "Content Studio",
      title: row.title,
      status: row.approval_status === "changes_requested" ? "changes" : "pending",
      meta: row.content_type,
      href: "/creators/content-studio",
      updatedAt: row.updated_at,
    })
  }

  const posts = await sql`
    select id, title, status, platform, updated_at
    from publish_queue
    where organization_id = ${org.id} and status = 'pending_approval'
    order by updated_at desc
    limit 100
  `
  for (const row of posts) {
    items.push({
      id: row.id,
      source: "publisher",
      module: "Publisher",
      title: row.title,
      status: "pending",
      meta: row.platform,
      href: "/creators/publisher",
      updatedAt: row.updated_at,
    })
  }

  const designs = await sql`
    select id, title, approval_status, design_type, updated_at
    from design_projects
    where organization_id = ${org.id}
      and approval_status in ('pending_approval', 'changes_requested')
    order by updated_at desc
    limit 100
  `
  for (const row of designs) {
    items.push({
      id: row.id,
      source: "design",
      module: "Design & Print",
      title: row.title,
      status: row.approval_status === "changes_requested" ? "changes" : "pending",
      meta: row.design_type,
      href: "/creators/design-print",
      updatedAt: row.updated_at,
    })
  }

  items.sort((a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt))
  return { approvals: items }
}

export async function decideCreatorsApproval(env = {}, payload = {}, slug = DEFAULT_ORG) {
  const source = String(payload.source || "").trim()
  const id = String(payload.id || "").trim()
  const decision = String(payload.decision || "").trim() // approve | changes
  if (!source || !id) throw Object.assign(new Error("source and id are required"), { status: 400 })
  if (!["approve", "changes"].includes(decision)) {
    throw Object.assign(new Error("decision must be approve or changes"), { status: 400 })
  }

  if (source === "content") {
    const status = decision === "approve" ? "approved" : "changes_requested"
    await setContentApproval(env, id, status, slug)
    return { ok: true, source, id, status }
  }
  if (source === "publisher") {
    const status = decision === "approve" ? "approved" : "draft"
    await setPublishStatus(env, id, status, {}, slug)
    return { ok: true, source, id, status }
  }
  if (source === "design") {
    const status = decision === "approve" ? "approved" : "changes_requested"
    await setDesignApproval(env, id, status, slug)
    return { ok: true, source, id, status }
  }
  throw Object.assign(new Error("Unknown approval source"), { status: 400 })
}
