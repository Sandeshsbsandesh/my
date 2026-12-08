import { sqlClient } from "./crm-db.js"
import { ensureTenant } from "./crm-service.js"

const DEFAULT_ORG = "goodkarma"

const COLLAB_STATUSES = new Set([
  "negotiation",
  "confirmed",
  "content_pending",
  "published",
  "payment_completed",
  "cancelled",
])

function normalizePlatforms(value) {
  if (Array.isArray(value)) {
    return value
      .map((row) => ({
        network: String(row.network || row.platform || "").trim().toLowerCase(),
        handle: String(row.handle || "").trim(),
        url: String(row.url || "").trim(),
        followers: Number(row.followers) || 0,
      }))
      .filter((row) => row.network || row.handle)
  }
  return []
}

function mapInfluencer(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    niche: row.niche,
    category: row.category,
    locationCity: row.location_city,
    locationRegion: row.location_region,
    platforms: row.platforms || [],
    followers: Number(row.followers) || 0,
    engagementRate: Number(row.engagement_rate) || 0,
    pricingInr: row.pricing_inr == null ? null : Number(row.pricing_inr),
    bankDetails: row.bank_details || {},
    portfolioUrls: row.portfolio_urls || [],
    notes: row.notes || "",
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function mapCollab(row) {
  return {
    id: row.id,
    influencerId: row.influencer_id,
    influencerName: row.influencer_name || null,
    campaignId: row.campaign_id,
    campaignName: row.campaign_name,
    deliverables: row.deliverables,
    paymentInr: Number(row.payment_inr) || 0,
    status: row.status,
    contentUrls: row.content_urls || [],
    notes: row.notes || "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export async function getInfluencerHubOverview(env = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)

  const [metrics] = await sql`
    select
      (select count(*)::int from influencers where organization_id = ${org.id} and status <> 'archived') as total_influencers,
      (select count(*)::int from influencer_collaborations
        where organization_id = ${org.id}
          and status in ('confirmed', 'content_pending', 'published')) as active_collaborations,
      (select count(*)::int from influencer_collaborations
        where organization_id = ${org.id} and status = 'negotiation') as pending_proposals,
      (select count(distinct coalesce(nullif(campaign_name, ''), campaign_id))::int
        from influencer_collaborations
        where organization_id = ${org.id}
          and coalesce(campaign_name, '') <> '') as campaigns_with_influencers,
      (select coalesce(sum(payment_inr), 0)::float
        from influencer_collaborations
        where organization_id = ${org.id}
          and status in ('confirmed', 'content_pending', 'published', 'payment_completed')) as total_spend
  `

  return {
    org: { id: org.id, name: org.name, slug: org.slug },
    metrics: {
      totalInfluencers: metrics?.total_influencers || 0,
      activeCollaborations: metrics?.active_collaborations || 0,
      pendingProposals: metrics?.pending_proposals || 0,
      campaignsWithInfluencers: metrics?.campaigns_with_influencers || 0,
      totalSpend: Number(metrics?.total_spend) || 0,
    },
  }
}

export async function listInfluencers(env = {}, slug = DEFAULT_ORG, filters = {}) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const q = String(filters.q || "").trim().toLowerCase()
  const niche = String(filters.niche || "").trim()
  const city = String(filters.city || "").trim()
  const platform = String(filters.platform || "").trim().toLowerCase()
  const limit = Math.min(Math.max(Number(filters.limit) || 100, 1), 300)

  let rows = await sql`
    select *
    from influencers
    where organization_id = ${org.id}
      and status <> 'archived'
    order by created_at desc
    limit ${limit}
  `

  if (q) {
    rows = rows.filter((r) =>
      `${r.name} ${r.email || ""} ${r.niche || ""} ${r.category || ""} ${r.location_city || ""}`
        .toLowerCase()
        .includes(q),
    )
  }
  if (niche) rows = rows.filter((r) => String(r.niche || "").toLowerCase() === niche.toLowerCase())
  if (city) rows = rows.filter((r) => String(r.location_city || "").toLowerCase() === city.toLowerCase())
  if (platform) {
    rows = rows.filter((r) =>
      (Array.isArray(r.platforms) ? r.platforms : []).some(
        (p) => String(p.network || p.platform || "").toLowerCase() === platform,
      ),
    )
  }

  return { org: { id: org.id, name: org.name, slug: org.slug }, influencers: rows.map(mapInfluencer) }
}

export async function createInfluencer(env = {}, payload = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const name = String(payload.name || "").trim()
  if (!name) throw Object.assign(new Error("Name is required"), { status: 400 })

  const platforms = normalizePlatforms(payload.platforms)
  const followers =
    Number(payload.followers) ||
    platforms.reduce((sum, p) => sum + (Number(p.followers) || 0), 0) ||
    0

  const [row] = await sql`
    insert into influencers (
      organization_id, name, email, phone, niche, category, location_city, location_region,
      platforms, followers, engagement_rate, pricing_inr, bank_details, portfolio_urls, notes, status
    ) values (
      ${org.id},
      ${name},
      ${String(payload.email || "").trim().toLowerCase() || null},
      ${String(payload.phone || "").trim() || null},
      ${String(payload.niche || payload.category || "").trim() || null},
      ${String(payload.category || payload.niche || "").trim() || null},
      ${String(payload.locationCity || payload.city || "").trim() || null},
      ${String(payload.locationRegion || payload.region || "").trim() || null},
      ${JSON.stringify(platforms)}::jsonb,
      ${followers},
      ${Number(payload.engagementRate || payload.engagement_rate) || 0},
      ${payload.pricingInr != null && payload.pricingInr !== "" ? Number(payload.pricingInr) : null},
      ${JSON.stringify(payload.bankDetails || {})}::jsonb,
      ${JSON.stringify(Array.isArray(payload.portfolioUrls) ? payload.portfolioUrls : [])}::jsonb,
      ${String(payload.notes || "").trim() || null},
      ${String(payload.status || "active")}
    )
    returning *
  `
  return { influencer: mapInfluencer(row) }
}

export async function updateInfluencer(env = {}, id, payload = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const existing = await sql`
    select * from influencers where organization_id = ${org.id} and id = ${id} limit 1
  `
  if (!existing[0]) throw Object.assign(new Error("Influencer not found"), { status: 404 })

  const cur = existing[0]
  const platforms = payload.platforms != null ? normalizePlatforms(payload.platforms) : cur.platforms
  const name = payload.name != null ? String(payload.name).trim() : cur.name
  if (!name) throw Object.assign(new Error("Name is required"), { status: 400 })

  const [row] = await sql`
    update influencers set
      name = ${name},
      email = ${payload.email != null ? String(payload.email).trim().toLowerCase() || null : cur.email},
      phone = ${payload.phone != null ? String(payload.phone).trim() || null : cur.phone},
      niche = ${payload.niche != null ? String(payload.niche).trim() || null : cur.niche},
      category = ${payload.category != null ? String(payload.category).trim() || null : cur.category},
      location_city = ${
        payload.locationCity != null || payload.city != null
          ? String(payload.locationCity || payload.city || "").trim() || null
          : cur.location_city
      },
      location_region = ${
        payload.locationRegion != null || payload.region != null
          ? String(payload.locationRegion || payload.region || "").trim() || null
          : cur.location_region
      },
      platforms = ${JSON.stringify(platforms)}::jsonb,
      followers = ${payload.followers != null ? Number(payload.followers) || 0 : cur.followers},
      engagement_rate = ${
        payload.engagementRate != null || payload.engagement_rate != null
          ? Number(payload.engagementRate ?? payload.engagement_rate) || 0
          : cur.engagement_rate
      },
      pricing_inr = ${
        payload.pricingInr != null
          ? payload.pricingInr === ""
            ? null
            : Number(payload.pricingInr)
          : cur.pricing_inr
      },
      bank_details = ${
        payload.bankDetails != null ? JSON.stringify(payload.bankDetails) : JSON.stringify(cur.bank_details || {})
      }::jsonb,
      portfolio_urls = ${
        payload.portfolioUrls != null
          ? JSON.stringify(payload.portfolioUrls)
          : JSON.stringify(cur.portfolio_urls || [])
      }::jsonb,
      notes = ${payload.notes != null ? String(payload.notes).trim() || null : cur.notes},
      status = ${payload.status != null ? String(payload.status) : cur.status},
      updated_at = now()
    where id = ${id} and organization_id = ${org.id}
    returning *
  `
  return { influencer: mapInfluencer(row) }
}

export async function listCollaborations(env = {}, slug = DEFAULT_ORG, filters = {}) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const status = String(filters.status || "").trim()
  const influencerId = String(filters.influencerId || "").trim()

  const rows = await sql`
    select c.*, i.name as influencer_name
    from influencer_collaborations c
    join influencers i on i.id = c.influencer_id
    where c.organization_id = ${org.id}
      and (${status || null}::text is null or c.status = ${status || null})
      and (${influencerId || null}::uuid is null or c.influencer_id = ${influencerId || null}::uuid)
    order by c.created_at desc
    limit 200
  `
  return { collaborations: rows.map(mapCollab) }
}

export async function createCollaboration(env = {}, payload = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const influencerId = String(payload.influencerId || "").trim()
  if (!influencerId) throw Object.assign(new Error("influencerId is required"), { status: 400 })

  const influencer = await sql`
    select id, name from influencers
    where organization_id = ${org.id} and id = ${influencerId}
    limit 1
  `
  if (!influencer[0]) throw Object.assign(new Error("Influencer not found"), { status: 404 })

  const status = String(payload.status || "negotiation").trim().toLowerCase()
  if (!COLLAB_STATUSES.has(status)) {
    throw Object.assign(new Error("Invalid collaboration status"), { status: 400 })
  }

  const [row] = await sql`
    insert into influencer_collaborations (
      organization_id, influencer_id, campaign_id, campaign_name, deliverables,
      payment_inr, status, content_urls, notes
    ) values (
      ${org.id},
      ${influencerId},
      ${String(payload.campaignId || "").trim() || null},
      ${String(payload.campaignName || "").trim() || "Untitled campaign"},
      ${String(payload.deliverables || "").trim()},
      ${Number(payload.paymentInr) || 0},
      ${status},
      ${JSON.stringify(Array.isArray(payload.contentUrls) ? payload.contentUrls : [])}::jsonb,
      ${String(payload.notes || "").trim() || null}
    )
    returning *
  `
  return {
    collaboration: mapCollab({ ...row, influencer_name: influencer[0].name }),
  }
}

export async function updateCollaboration(env = {}, id, payload = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const existing = await sql`
    select c.*, i.name as influencer_name
    from influencer_collaborations c
    join influencers i on i.id = c.influencer_id
    where c.organization_id = ${org.id} and c.id = ${id}
    limit 1
  `
  if (!existing[0]) throw Object.assign(new Error("Collaboration not found"), { status: 404 })
  const cur = existing[0]

  let status = cur.status
  if (payload.status != null) {
    status = String(payload.status).trim().toLowerCase()
    if (!COLLAB_STATUSES.has(status)) {
      throw Object.assign(new Error("Invalid collaboration status"), { status: 400 })
    }
  }

  const [row] = await sql`
    update influencer_collaborations set
      campaign_name = ${
        payload.campaignName != null ? String(payload.campaignName).trim() : cur.campaign_name
      },
      campaign_id = ${
        payload.campaignId != null ? String(payload.campaignId).trim() || null : cur.campaign_id
      },
      deliverables = ${
        payload.deliverables != null ? String(payload.deliverables).trim() : cur.deliverables
      },
      payment_inr = ${payload.paymentInr != null ? Number(payload.paymentInr) || 0 : cur.payment_inr},
      status = ${status},
      content_urls = ${
        payload.contentUrls != null
          ? JSON.stringify(payload.contentUrls)
          : JSON.stringify(cur.content_urls || [])
      }::jsonb,
      notes = ${payload.notes != null ? String(payload.notes).trim() || null : cur.notes},
      updated_at = now()
    where id = ${id} and organization_id = ${org.id}
    returning *
  `
  return { collaboration: mapCollab({ ...row, influencer_name: cur.influencer_name }) }
}
