import { randomUUID } from "node:crypto"
import { sqlClient } from "./crm-db.js"
import { ensureTenant } from "./crm-service.js"

const DEFAULT_ORG = "goodkarma"

export const AD_PLATFORMS = ["facebook_ads", "instagram_ads", "google_ads", "linkedin_ads"]
export const BOOST_STATUSES = ["draft", "validating", "live", "paused", "ended", "failed"]
export const BOOST_OBJECTIVES = ["awareness", "traffic", "engagement", "leads", "conversions", "sales"]
export const PR_RELEASE_STATUSES = ["draft", "ready", "distributed", "archived"]
export const PR_OUTREACH_STATUSES = ["queued", "sent", "replied", "declined", "covered"]

function num(v, fallback = 0) {
  const n = Number(v)
  return Number.isFinite(n) ? n : fallback
}

function derivedMetrics(row) {
  const impressions = num(row.impressions)
  const clicks = num(row.clicks)
  const spend = num(row.spend_inr)
  const conversions = num(row.conversions)
  const cpc = clicks > 0 ? spend / clicks : 0
  const cpm = impressions > 0 ? (spend / impressions) * 1000 : 0
  const ctr = impressions > 0 ? (clicks / impressions) * 100 : 0
  const roas = spend > 0 ? (conversions * 500) / spend : 0 // placeholder value/conversion
  return {
    impressions,
    reach: num(row.reach),
    clicks,
    conversions,
    spend,
    cpc: Math.round(cpc * 100) / 100,
    cpm: Math.round(cpm * 100) / 100,
    ctr: Math.round(ctr * 100) / 100,
    roas: Math.round(roas * 100) / 100,
  }
}

function mapBoost(row) {
  const metrics = derivedMetrics(row)
  return {
    id: row.id,
    brandName: row.brand_name,
    campaignId: row.campaign_id,
    campaignName: row.campaign_name,
    creativeTitle: row.creative_title,
    contentId: row.content_id,
    publishId: row.publish_id,
    adPlatform: row.ad_platform,
    adAccount: row.ad_account,
    audience: row.audience || "",
    budgetInr: num(row.budget_inr),
    startsOn: row.starts_on,
    endsOn: row.ends_on,
    objective: row.objective,
    status: row.status,
    externalCampaignId: row.external_campaign_id,
    externalAdId: row.external_ad_id,
    failReason: row.fail_reason,
    metrics,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function mapContact(row) {
  return {
    id: row.id,
    name: row.name,
    outlet: row.outlet,
    beat: row.beat,
    email: row.email,
    phone: row.phone,
    city: row.city,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function mapRelease(row) {
  return {
    id: row.id,
    title: row.title,
    brandName: row.brand_name,
    campaignName: row.campaign_name,
    body: row.body || "",
    status: row.status,
    distributedAt: row.distributed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function mapOutreach(row) {
  return {
    id: row.id,
    releaseId: row.release_id,
    contactId: row.contact_id,
    status: row.status,
    responseNotes: row.response_notes,
    sentAt: row.sent_at,
    contactName: row.contact_name || null,
    outlet: row.outlet || null,
    releaseTitle: row.release_title || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function mapCoverage(row) {
  return {
    id: row.id,
    releaseId: row.release_id,
    outlet: row.outlet,
    headline: row.headline,
    url: row.url,
    publishedOn: row.published_on,
    sentiment: row.sentiment,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export async function getBoostPrOverview(env = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const [m] = await sql`
    select
      (select count(*)::int from boost_campaigns where organization_id = ${org.id}) as boosts_total,
      (select count(*)::int from boost_campaigns where organization_id = ${org.id} and status = 'live') as boosts_live,
      (select coalesce(sum(budget_inr),0)::float from boost_campaigns where organization_id = ${org.id}) as budget_total,
      (select coalesce(sum(spend_inr),0)::float from boost_campaigns where organization_id = ${org.id}) as spend_total,
      (select coalesce(sum(impressions),0)::int from boost_campaigns where organization_id = ${org.id}) as impressions,
      (select coalesce(sum(clicks),0)::int from boost_campaigns where organization_id = ${org.id}) as clicks,
      (select count(*)::int from pr_contacts where organization_id = ${org.id}) as contacts,
      (select count(*)::int from pr_releases where organization_id = ${org.id}) as releases,
      (select count(*)::int from pr_outreach where organization_id = ${org.id}) as outreach,
      (select count(*)::int from pr_coverage where organization_id = ${org.id}) as coverage
  `
  const spend = num(m?.spend_total)
  const clicks = num(m?.clicks)
  const impressions = num(m?.impressions)
  return {
    metrics: {
      boostsTotal: m?.boosts_total || 0,
      boostsLive: m?.boosts_live || 0,
      budgetTotal: num(m?.budget_total),
      spendTotal: spend,
      impressions,
      clicks,
      ctr: impressions > 0 ? Math.round((clicks / impressions) * 10000) / 100 : 0,
      contacts: m?.contacts || 0,
      releases: m?.releases || 0,
      outreach: m?.outreach || 0,
      coverage: m?.coverage || 0,
    },
  }
}

export async function listBoostCampaigns(env = {}, slug = DEFAULT_ORG, filters = {}) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const platform = String(filters.platform || "").trim()
  const status = String(filters.status || "").trim()
  let rows = await sql`
    select * from boost_campaigns
    where organization_id = ${org.id}
    order by updated_at desc
    limit 200
  `
  if (platform) rows = rows.filter((r) => r.ad_platform === platform)
  if (status) rows = rows.filter((r) => r.status === status)
  return { campaigns: rows.map(mapBoost) }
}

export async function createBoostCampaign(env = {}, payload = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const creativeTitle = String(payload.creativeTitle || payload.creative_title || payload.title || "").trim()
  if (!creativeTitle) throw Object.assign(new Error("creativeTitle is required"), { status: 400 })

  const adPlatform = String(payload.adPlatform || payload.ad_platform || "instagram_ads").trim()
  if (!AD_PLATFORMS.includes(adPlatform)) {
    throw Object.assign(new Error("Unsupported ad platform"), { status: 400 })
  }

  const objective = String(payload.objective || "awareness").trim()
  const budget = num(payload.budgetInr ?? payload.budget_inr ?? payload.budget, 0)
  if (budget <= 0) throw Object.assign(new Error("budget must be greater than 0"), { status: 400 })

  const rows = await sql`
    insert into boost_campaigns (
      organization_id, brand_name, campaign_id, campaign_name, creative_title,
      content_id, publish_id, ad_platform, ad_account, audience, budget_inr,
      starts_on, ends_on, objective, status
    ) values (
      ${org.id},
      ${String(payload.brandName || payload.brand_name || "").trim() || null},
      ${String(payload.campaignId || payload.campaign_id || "").trim() || null},
      ${String(payload.campaignName || payload.campaign_name || "").trim() || null},
      ${creativeTitle},
      ${payload.contentId || payload.content_id || null},
      ${payload.publishId || payload.publish_id || null},
      ${adPlatform},
      ${String(payload.adAccount || payload.ad_account || "").trim() || null},
      ${String(payload.audience || "").trim()},
      ${budget},
      ${payload.startsOn || payload.starts_on || null},
      ${payload.endsOn || payload.ends_on || null},
      ${BOOST_OBJECTIVES.includes(objective) ? objective : "awareness"},
      'draft'
    )
    returning *
  `
  return { campaign: mapBoost(rows[0]) }
}

/** Simulated platform connect → validate → create → store external IDs */
export async function launchBoostCampaign(env = {}, id, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const existing = await sql`
    select * from boost_campaigns
    where organization_id = ${org.id} and id = ${id}
    limit 1
  `
  const cur = existing[0]
  if (!cur) throw Object.assign(new Error("Campaign not found"), { status: 404 })
  if (!["draft", "failed", "paused"].includes(cur.status)) {
    throw Object.assign(new Error("Only draft, failed, or paused campaigns can launch"), { status: 400 })
  }
  if (!cur.ad_account) {
    throw Object.assign(new Error("adAccount is required before launch"), { status: 400 })
  }
  if (num(cur.budget_inr) <= 0) {
    throw Object.assign(new Error("budget must be available"), { status: 400 })
  }

  await sql`
    update boost_campaigns set status = 'validating', fail_reason = null, updated_at = now()
    where id = ${id} and organization_id = ${org.id}
  `

  // Simulated API create
  const externalCampaignId = `ext_camp_${randomUUID().slice(0, 8)}`
  const externalAdId = `ext_ad_${randomUUID().slice(0, 8)}`
  const seedImpressions = Math.floor(2000 + Math.random() * 8000)
  const seedClicks = Math.floor(seedImpressions * (0.01 + Math.random() * 0.04))
  const seedReach = Math.floor(seedImpressions * (0.6 + Math.random() * 0.3))
  const seedSpend = Math.min(num(cur.budget_inr) * 0.15, num(cur.budget_inr))
  const seedConversions = Math.floor(seedClicks * (0.02 + Math.random() * 0.08))

  const rows = await sql`
    update boost_campaigns set
      status = 'live',
      external_campaign_id = ${externalCampaignId},
      external_ad_id = ${externalAdId},
      impressions = ${seedImpressions},
      reach = ${seedReach},
      clicks = ${seedClicks},
      conversions = ${seedConversions},
      spend_inr = ${Math.round(seedSpend * 100) / 100},
      fail_reason = null,
      updated_at = now()
    where id = ${id} and organization_id = ${org.id}
    returning *
  `
  return {
    campaign: mapBoost(rows[0]),
    message: "Connected, validated, and created campaign (simulated platform API)",
  }
}

export async function refreshBoostMetrics(env = {}, id, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const existing = await sql`
    select * from boost_campaigns
    where organization_id = ${org.id} and id = ${id}
    limit 1
  `
  const cur = existing[0]
  if (!cur) throw Object.assign(new Error("Campaign not found"), { status: 404 })
  if (cur.status !== "live") {
    throw Object.assign(new Error("Only live campaigns refresh metrics"), { status: 400 })
  }

  const impressions = num(cur.impressions) + Math.floor(400 + Math.random() * 2000)
  const clicks = num(cur.clicks) + Math.floor(5 + Math.random() * 40)
  const reach = Math.max(num(cur.reach), Math.floor(impressions * 0.7))
  const conversions = num(cur.conversions) + Math.floor(Math.random() * 4)
  const spend = Math.min(num(cur.budget_inr), num(cur.spend_inr) + num(cur.budget_inr) * 0.05)

  const rows = await sql`
    update boost_campaigns set
      impressions = ${impressions},
      reach = ${reach},
      clicks = ${clicks},
      conversions = ${conversions},
      spend_inr = ${Math.round(spend * 100) / 100},
      updated_at = now()
    where id = ${id} and organization_id = ${org.id}
    returning *
  `
  return { campaign: mapBoost(rows[0]), message: "Metrics refreshed" }
}

export async function setBoostStatus(env = {}, id, status, payload = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  if (!BOOST_STATUSES.includes(status)) {
    throw Object.assign(new Error("Invalid status"), { status: 400 })
  }
  const rows = await sql`
    update boost_campaigns set
      status = ${status},
      fail_reason = ${payload.failReason || payload.fail_reason || null},
      updated_at = now()
    where organization_id = ${org.id} and id = ${id}
    returning *
  `
  if (!rows[0]) throw Object.assign(new Error("Campaign not found"), { status: 404 })
  return { campaign: mapBoost(rows[0]) }
}

export async function listPrContacts(env = {}, slug = DEFAULT_ORG, filters = {}) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const q = String(filters.q || "").trim().toLowerCase()
  let rows = await sql`
    select * from pr_contacts
    where organization_id = ${org.id}
    order by updated_at desc
    limit 200
  `
  if (q) {
    rows = rows.filter((r) =>
      `${r.name} ${r.outlet || ""} ${r.beat || ""} ${r.city || ""} ${r.email || ""}`.toLowerCase().includes(q),
    )
  }
  return { contacts: rows.map(mapContact) }
}

export async function createPrContact(env = {}, payload = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const name = String(payload.name || "").trim()
  if (!name) throw Object.assign(new Error("name is required"), { status: 400 })
  const rows = await sql`
    insert into pr_contacts (
      organization_id, name, outlet, beat, email, phone, city, notes
    ) values (
      ${org.id},
      ${name},
      ${String(payload.outlet || "").trim() || null},
      ${String(payload.beat || "").trim() || null},
      ${String(payload.email || "").trim() || null},
      ${String(payload.phone || "").trim() || null},
      ${String(payload.city || "").trim() || null},
      ${String(payload.notes || "").trim() || null}
    )
    returning *
  `
  return { contact: mapContact(rows[0]) }
}

export async function listPrReleases(env = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const rows = await sql`
    select * from pr_releases
    where organization_id = ${org.id}
    order by updated_at desc
    limit 100
  `
  return { releases: rows.map(mapRelease) }
}

export async function createPrRelease(env = {}, payload = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const title = String(payload.title || "").trim()
  if (!title) throw Object.assign(new Error("title is required"), { status: 400 })
  const rows = await sql`
    insert into pr_releases (
      organization_id, title, brand_name, campaign_name, body, status
    ) values (
      ${org.id},
      ${title},
      ${String(payload.brandName || payload.brand_name || "").trim() || null},
      ${String(payload.campaignName || payload.campaign_name || "").trim() || null},
      ${String(payload.body || "").trim()},
      ${PR_RELEASE_STATUSES.includes(payload.status) ? payload.status : "draft"}
    )
    returning *
  `
  return { release: mapRelease(rows[0]) }
}

export async function updatePrRelease(env = {}, id, payload = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const existing = await sql`
    select * from pr_releases where organization_id = ${org.id} and id = ${id} limit 1
  `
  if (!existing[0]) throw Object.assign(new Error("Release not found"), { status: 404 })
  const cur = existing[0]
  let status = payload.status != null ? String(payload.status) : cur.status
  if (!PR_RELEASE_STATUSES.includes(status)) status = cur.status
  let distributedAt = cur.distributed_at
  if (status === "distributed" && !distributedAt) distributedAt = new Date().toISOString()

  const rows = await sql`
    update pr_releases set
      title = ${payload.title != null ? String(payload.title).trim() : cur.title},
      body = ${payload.body != null ? String(payload.body) : cur.body},
      brand_name = ${payload.brandName != null || payload.brand_name != null
        ? String(payload.brandName || payload.brand_name || "").trim() || null
        : cur.brand_name},
      campaign_name = ${payload.campaignName != null || payload.campaign_name != null
        ? String(payload.campaignName || payload.campaign_name || "").trim() || null
        : cur.campaign_name},
      status = ${status},
      distributed_at = ${distributedAt},
      updated_at = now()
    where organization_id = ${org.id} and id = ${id}
    returning *
  `
  return { release: mapRelease(rows[0]) }
}

export async function distributePrRelease(env = {}, id, payload = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const releaseRows = await sql`
    select * from pr_releases where organization_id = ${org.id} and id = ${id} limit 1
  `
  if (!releaseRows[0]) throw Object.assign(new Error("Release not found"), { status: 404 })

  const contactIds = Array.isArray(payload.contactIds)
    ? payload.contactIds
    : Array.isArray(payload.contact_ids)
      ? payload.contact_ids
      : []

  let targets = contactIds
  if (!targets.length) {
    const all = await sql`
      select id from pr_contacts where organization_id = ${org.id} order by updated_at desc limit 50
    `
    targets = all.map((r) => r.id)
  }
  if (!targets.length) {
    throw Object.assign(new Error("Add media contacts before distributing"), { status: 400 })
  }

  const outreach = []
  for (const contactId of targets) {
    const rows = await sql`
      insert into pr_outreach (
        organization_id, release_id, contact_id, status, sent_at
      ) values (
        ${org.id}, ${id}, ${contactId}, 'sent', now()
      )
      returning *
    `
    outreach.push(mapOutreach(rows[0]))
  }

  await sql`
    update pr_releases set status = 'distributed', distributed_at = now(), updated_at = now()
    where id = ${id} and organization_id = ${org.id}
  `

  return { outreach, message: `Distributed to ${outreach.length} contact(s)` }
}

export async function listPrOutreach(env = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const rows = await sql`
    select o.*,
      c.name as contact_name,
      c.outlet as outlet,
      r.title as release_title
    from pr_outreach o
    left join pr_contacts c on c.id = o.contact_id
    left join pr_releases r on r.id = o.release_id
    where o.organization_id = ${org.id}
    order by o.updated_at desc
    limit 200
  `
  return { outreach: rows.map(mapOutreach) }
}

export async function updatePrOutreach(env = {}, id, payload = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const status = String(payload.status || "").trim()
  if (status && !PR_OUTREACH_STATUSES.includes(status)) {
    throw Object.assign(new Error("Invalid outreach status"), { status: 400 })
  }
  const rows = await sql`
    update pr_outreach set
      status = coalesce(${status || null}, status),
      response_notes = coalesce(${payload.responseNotes || payload.response_notes || null}, response_notes),
      updated_at = now()
    where organization_id = ${org.id} and id = ${id}
    returning *
  `
  if (!rows[0]) throw Object.assign(new Error("Outreach not found"), { status: 404 })
  return { outreach: mapOutreach(rows[0]) }
}

export async function listPrCoverage(env = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const rows = await sql`
    select * from pr_coverage
    where organization_id = ${org.id}
    order by coalesce(published_on, created_at::date) desc
    limit 200
  `
  return { coverage: rows.map(mapCoverage) }
}

export async function createPrCoverage(env = {}, payload = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const outlet = String(payload.outlet || "").trim()
  const headline = String(payload.headline || "").trim()
  if (!outlet || !headline) {
    throw Object.assign(new Error("outlet and headline are required"), { status: 400 })
  }
  const rows = await sql`
    insert into pr_coverage (
      organization_id, release_id, outlet, headline, url, published_on, sentiment, notes
    ) values (
      ${org.id},
      ${payload.releaseId || payload.release_id || null},
      ${outlet},
      ${headline},
      ${String(payload.url || "").trim() || null},
      ${payload.publishedOn || payload.published_on || null},
      ${String(payload.sentiment || "neutral").trim() || "neutral"},
      ${String(payload.notes || "").trim() || null}
    )
    returning *
  `
  return { coverage: mapCoverage(rows[0]) }
}
