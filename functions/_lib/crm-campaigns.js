import { sqlClient } from "./crm-db.js"
import { ensureTenant } from "./crm-service.js"

const DEFAULT_ORG = "goodkarma"

export const CAMPAIGN_STATUSES = ["draft", "upcoming", "active", "completed", "archived"]
export const CAMPAIGN_OBJECTIVES = [
  "brand_awareness",
  "engagement",
  "traffic",
  "leads",
  "sales",
  "product_launch",
  "event",
]
export const ACTIVITY_TYPES = ["strategy", "content", "influencer", "publishing", "paid", "reporting"]
export const ACTIVITY_STATUSES = ["pending", "in_progress", "done"]

const ACTIVITY_BLUEPRINT = [
  {
    type: "strategy",
    title: "Campaign Strategy",
    detail: (c) => `Objective, audience and budget — ${c.objective.replace(/_/g, " ")}, ${c.target_audience || "audience TBD"}, ₹${Number(c.budget_inr || 0).toLocaleString("en-IN")}`,
    modulePath: "/creators/campaign-planner",
    sort: 1,
  },
  {
    type: "content",
    title: "Content Production",
    detail: () => "10 posts, 4 reels, 2 banners",
    modulePath: "/creators/content-studio",
    sort: 2,
  },
  {
    type: "influencer",
    title: "Influencer Collaboration",
    detail: () => "3 influencers assigned",
    modulePath: "/creators/influencer-hub",
    sort: 3,
  },
  {
    type: "publishing",
    title: "Publishing Schedule",
    detail: () => "Schedule approved content",
    modulePath: "/creators/publisher",
    sort: 4,
  },
  {
    type: "paid",
    title: "Paid Promotions",
    detail: (c) => {
      const ads = Math.round(Number(c.budget_inr || 0) * 0.4)
      return `₹${ads.toLocaleString("en-IN")} advertising allocation`
    },
    modulePath: "/creators/boost-pr",
    sort: 5,
  },
  {
    type: "reporting",
    title: "Campaign Reporting",
    detail: () => "Reach, engagement and conversions",
    modulePath: "/creators/analytics",
    sort: 6,
  },
]

function num(v, fallback = 0) {
  const n = Number(v)
  return Number.isFinite(n) ? n : fallback
}

function mapActivity(row) {
  return {
    id: row.id,
    campaignId: row.campaign_id,
    activityType: row.activity_type,
    title: row.title,
    detail: row.detail || "",
    status: row.status,
    sortOrder: row.sort_order,
    modulePath: row.module_path,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function mapCampaign(row, extras = {}) {
  return {
    id: row.id,
    name: row.name,
    brandName: row.brand_name,
    objective: row.objective,
    platforms: Array.isArray(row.platforms) ? row.platforms : [],
    startsOn: row.starts_on,
    endsOn: row.ends_on,
    budgetInr: num(row.budget_inr),
    targetAudience: row.target_audience,
    assignedTeam: row.assigned_team,
    status: row.status,
    notes: row.notes,
    reach: num(row.reach),
    engagement: num(row.engagement),
    conversions: num(row.conversions),
    spendInr: num(row.spend_inr),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    ...extras,
  }
}

async function seedActivities(sql, orgId, campaign) {
  for (const bp of ACTIVITY_BLUEPRINT) {
    await sql`
      insert into campaign_activities (
        organization_id, campaign_id, activity_type, title, detail, status, sort_order, module_path
      ) values (
        ${orgId},
        ${campaign.id},
        ${bp.type},
        ${bp.title},
        ${bp.detail(campaign)},
        ${bp.type === "strategy" ? "in_progress" : "pending"},
        ${bp.sort},
        ${bp.modulePath}
      )
      on conflict (campaign_id, activity_type) do nothing
    `
  }
}

async function linkedCounts(sql, orgId, campaignId, campaignName) {
  const id = String(campaignId)
  const name = String(campaignName || "")
  const [content] = await sql`
    select count(*)::int as n from content_items
    where organization_id = ${orgId}
      and (campaign_id = ${id} or (${name} <> '' and campaign_name = ${name}))
  `
  const [collabs] = await sql`
    select count(*)::int as n from influencer_collaborations
    where organization_id = ${orgId}
      and (campaign_id = ${id} or (${name} <> '' and campaign_name = ${name}))
  `
  const [posts] = await sql`
    select count(*)::int as n from publish_queue
    where organization_id = ${orgId}
      and (
        campaign_id = ${id}
        or (${name} <> '' and campaign_name = ${name})
      )
  `
  const [ads] = await sql`
    select count(*)::int as n,
           coalesce(sum(spend_inr),0)::float as spend
    from boost_campaigns
    where organization_id = ${orgId}
      and (campaign_id = ${id} or (${name} <> '' and campaign_name = ${name}))
  `
  const [pr] = await sql`
    select count(*)::int as n from pr_releases
    where organization_id = ${orgId}
      and (${name} <> '' and campaign_name = ${name})
  `
  return {
    contentItems: content?.n || 0,
    collaborations: collabs?.n || 0,
    scheduledPosts: posts?.n || 0,
    ads: ads?.n || 0,
    adSpend: num(ads?.spend),
    prReleases: pr?.n || 0,
  }
}

export async function getCampaignPlannerOverview(env = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const today = new Date().toISOString().slice(0, 10)

  const [m] = await sql`
    select
      (select count(*)::int from marketing_campaigns where organization_id = ${org.id} and status <> 'archived') as total,
      (select count(*)::int from marketing_campaigns where organization_id = ${org.id} and status = 'active') as active,
      (select count(*)::int from marketing_campaigns where organization_id = ${org.id} and status = 'upcoming') as upcoming,
      (select count(*)::int from marketing_campaigns where organization_id = ${org.id} and status = 'completed') as completed,
      (select coalesce(sum(budget_inr),0)::float from marketing_campaigns where organization_id = ${org.id} and status <> 'archived') as budgets,
      (select coalesce(sum(spend_inr),0)::float from marketing_campaigns where organization_id = ${org.id}) as spend,
      (select coalesce(sum(reach),0)::int from marketing_campaigns where organization_id = ${org.id}) as reach,
      (select coalesce(sum(engagement),0)::int from marketing_campaigns where organization_id = ${org.id}) as engagement,
      (select coalesce(sum(conversions),0)::int from marketing_campaigns where organization_id = ${org.id}) as conversions,
      (select count(*)::int from campaign_activities a
        join marketing_campaigns c on c.id = a.campaign_id
        where a.organization_id = ${org.id} and a.status = 'pending' and c.status in ('upcoming','active')) as pending_tasks
  `

  // Auto-bump upcoming → active / active → completed by dates (soft)
  await sql`
    update marketing_campaigns set status = 'active', updated_at = now()
    where organization_id = ${org.id}
      and status = 'upcoming'
      and starts_on is not null and starts_on <= ${today}::date
      and (ends_on is null or ends_on >= ${today}::date)
  `
  await sql`
    update marketing_campaigns set status = 'completed', updated_at = now()
    where organization_id = ${org.id}
      and status = 'active'
      and ends_on is not null and ends_on < ${today}::date
  `

  return {
    metrics: {
      total: m?.total || 0,
      active: m?.active || 0,
      upcoming: m?.upcoming || 0,
      completed: m?.completed || 0,
      budgets: num(m?.budgets),
      spend: num(m?.spend),
      pendingTasks: m?.pending_tasks || 0,
      reach: m?.reach || 0,
      engagement: m?.engagement || 0,
      conversions: m?.conversions || 0,
    },
  }
}

export async function listCampaigns(env = {}, slug = DEFAULT_ORG, filters = {}) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const status = String(filters.status || "").trim()
  const q = String(filters.q || "").trim().toLowerCase()

  let rows = await sql`
    select * from marketing_campaigns
    where organization_id = ${org.id}
    order by coalesce(starts_on, created_at::date) desc, updated_at desc
    limit 200
  `
  if (status) rows = rows.filter((r) => r.status === status)
  if (q) {
    rows = rows.filter((r) =>
      `${r.name} ${r.brand_name || ""} ${r.objective} ${r.assigned_team || ""}`.toLowerCase().includes(q),
    )
  }

  const campaigns = []
  for (const row of rows) {
    const [pending] = await sql`
      select count(*)::int as n from campaign_activities
      where campaign_id = ${row.id} and status = 'pending'
    `
    const links = await linkedCounts(sql, org.id, row.id, row.name)
    campaigns.push(
      mapCampaign(row, {
        pendingTasks: pending?.n || 0,
        links,
      }),
    )
  }
  return { campaigns }
}

export async function getCampaign(env = {}, id, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  if (!id) throw Object.assign(new Error("id is required"), { status: 400 })
  const rows = await sql`
    select * from marketing_campaigns
    where organization_id = ${org.id} and id = ${id}
    limit 1
  `
  if (!rows[0]) throw Object.assign(new Error("Campaign not found"), { status: 404 })
  const activities = await sql`
    select * from campaign_activities
    where campaign_id = ${id}
    order by sort_order asc
  `
  const links = await linkedCounts(sql, org.id, rows[0].id, rows[0].name)
  return {
    campaign: mapCampaign(rows[0], { links }),
    activities: activities.map(mapActivity),
  }
}

export async function createCampaign(env = {}, payload = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const name = String(payload.name || payload.campaignName || "").trim()
  if (!name) throw Object.assign(new Error("Campaign name is required"), { status: 400 })

  let platforms = payload.platforms
  if (typeof platforms === "string") {
    platforms = platforms.split(/[,|]/).map((s) => s.trim().toLowerCase()).filter(Boolean)
  }
  if (!Array.isArray(platforms)) platforms = []

  let objective = String(payload.objective || "brand_awareness").trim().toLowerCase().replace(/\s+/g, "_")
  if (!CAMPAIGN_OBJECTIVES.includes(objective)) {
    // allow free-text objectives stored as-is if not in enum-like list
    objective = String(payload.objective || "brand_awareness").trim() || "brand_awareness"
  }

  const budget = num(payload.budgetInr ?? payload.budget_inr ?? payload.budget, 0)
  const startsOn = payload.startsOn || payload.starts_on || payload.startDate || null
  const endsOn = payload.endsOn || payload.ends_on || payload.endDate || null

  let status = String(payload.status || "upcoming").trim()
  if (!CAMPAIGN_STATUSES.includes(status)) status = "upcoming"
  const today = new Date().toISOString().slice(0, 10)
  if (startsOn && startsOn <= today && (!endsOn || endsOn >= today) && status === "upcoming") {
    status = "active"
  }

  const rows = await sql`
    insert into marketing_campaigns (
      organization_id, name, brand_name, objective, platforms,
      starts_on, ends_on, budget_inr, target_audience, assigned_team, status, notes
    ) values (
      ${org.id},
      ${name},
      ${String(payload.brandName || payload.brand_name || payload.brand || "").trim() || null},
      ${objective},
      ${platforms},
      ${startsOn},
      ${endsOn},
      ${budget},
      ${String(payload.targetAudience || payload.target_audience || "").trim() || null},
      ${String(payload.assignedTeam || payload.assigned_team || "").trim() || null},
      ${status},
      ${String(payload.notes || "").trim() || null}
    )
    returning *
  `
  const campaign = rows[0]
  await seedActivities(sql, org.id, campaign)
  return getCampaign(env, campaign.id, slug)
}

export async function updateCampaign(env = {}, id, payload = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const existing = await sql`
    select * from marketing_campaigns where organization_id = ${org.id} and id = ${id} limit 1
  `
  const cur = existing[0]
  if (!cur) throw Object.assign(new Error("Campaign not found"), { status: 404 })

  let platforms = payload.platforms !== undefined ? payload.platforms : cur.platforms
  if (typeof platforms === "string") {
    platforms = platforms.split(/[,|]/).map((s) => s.trim().toLowerCase()).filter(Boolean)
  }

  let status = payload.status != null ? String(payload.status).trim() : cur.status
  if (!CAMPAIGN_STATUSES.includes(status)) status = cur.status

  const rows = await sql`
    update marketing_campaigns set
      name = ${payload.name != null ? String(payload.name).trim() : cur.name},
      brand_name = ${
        payload.brandName != null || payload.brand_name != null || payload.brand != null
          ? String(payload.brandName || payload.brand_name || payload.brand || "").trim() || null
          : cur.brand_name
      },
      objective = ${payload.objective != null ? String(payload.objective).trim() : cur.objective},
      platforms = ${platforms},
      starts_on = ${
        payload.startsOn !== undefined || payload.starts_on !== undefined || payload.startDate !== undefined
          ? payload.startsOn || payload.starts_on || payload.startDate || null
          : cur.starts_on
      },
      ends_on = ${
        payload.endsOn !== undefined || payload.ends_on !== undefined || payload.endDate !== undefined
          ? payload.endsOn || payload.ends_on || payload.endDate || null
          : cur.ends_on
      },
      budget_inr = ${
        payload.budgetInr != null || payload.budget_inr != null || payload.budget != null
          ? num(payload.budgetInr ?? payload.budget_inr ?? payload.budget)
          : cur.budget_inr
      },
      target_audience = ${
        payload.targetAudience != null || payload.target_audience != null
          ? String(payload.targetAudience || payload.target_audience || "").trim() || null
          : cur.target_audience
      },
      assigned_team = ${
        payload.assignedTeam != null || payload.assigned_team != null
          ? String(payload.assignedTeam || payload.assigned_team || "").trim() || null
          : cur.assigned_team
      },
      status = ${status},
      notes = ${payload.notes != null ? String(payload.notes).trim() || null : cur.notes},
      reach = ${payload.reach != null ? num(payload.reach) : cur.reach},
      engagement = ${payload.engagement != null ? num(payload.engagement) : cur.engagement},
      conversions = ${payload.conversions != null ? num(payload.conversions) : cur.conversions},
      spend_inr = ${
        payload.spendInr != null || payload.spend_inr != null
          ? num(payload.spendInr ?? payload.spend_inr)
          : cur.spend_inr
      },
      updated_at = now()
    where organization_id = ${org.id} and id = ${id}
    returning *
  `
  return getCampaign(env, rows[0].id, slug)
}

export async function updateCampaignActivity(env = {}, activityId, payload = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const status = payload.status != null ? String(payload.status).trim() : null
  if (status && !ACTIVITY_STATUSES.includes(status)) {
    throw Object.assign(new Error("Invalid activity status"), { status: 400 })
  }
  const rows = await sql`
    update campaign_activities set
      status = coalesce(${status}, status),
      detail = coalesce(${payload.detail != null ? String(payload.detail) : null}, detail),
      title = coalesce(${payload.title != null ? String(payload.title).trim() : null}, title),
      updated_at = now()
    where organization_id = ${org.id} and id = ${activityId}
    returning *
  `
  if (!rows[0]) throw Object.assign(new Error("Activity not found"), { status: 404 })
  return { activity: mapActivity(rows[0]) }
}

export async function refreshCampaignPerformance(env = {}, id, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const existing = await sql`
    select * from marketing_campaigns where organization_id = ${org.id} and id = ${id} limit 1
  `
  const cur = existing[0]
  if (!cur) throw Object.assign(new Error("Campaign not found"), { status: 404 })

  const links = await linkedCounts(sql, org.id, cur.id, cur.name)
  const [pub] = await sql`
    select
      count(*) filter (where status = 'published')::int as published,
      count(*)::int as total
    from publish_queue
    where organization_id = ${org.id}
      and (campaign_id = ${String(cur.id)} or campaign_name = ${cur.name})
  `
  const [ads] = await sql`
    select
      coalesce(sum(impressions),0)::int as impressions,
      coalesce(sum(clicks),0)::int as clicks,
      coalesce(sum(conversions),0)::int as conversions,
      coalesce(sum(spend_inr),0)::float as spend,
      coalesce(sum(reach),0)::int as reach
    from boost_campaigns
    where organization_id = ${org.id}
      and (campaign_id = ${String(cur.id)} or campaign_name = ${cur.name})
  `

  const reach = Math.max(num(cur.reach), num(ads?.reach) + (pub?.published || 0) * 1200)
  const engagement = Math.max(num(cur.engagement), num(ads?.clicks) + (pub?.published || 0) * 80)
  const conversions = Math.max(num(cur.conversions), num(ads?.conversions))
  const spend = Math.max(num(cur.spend_inr), num(ads?.spend))

  await sql`
    update marketing_campaigns set
      reach = ${reach},
      engagement = ${engagement},
      conversions = ${conversions},
      spend_inr = ${spend},
      updated_at = now()
    where id = ${id} and organization_id = ${org.id}
  `

  // Mark reporting in progress if there is linked activity
  if (links.contentItems + links.ads + links.scheduledPosts > 0) {
    await sql`
      update campaign_activities set status = 'in_progress', updated_at = now()
      where campaign_id = ${id} and activity_type = 'reporting' and status = 'pending'
    `
  }

  return getCampaign(env, id, slug)
}
