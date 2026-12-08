import { randomUUID } from "node:crypto"
import { sqlClient } from "./crm-db.js"
import { ensureTenant } from "./crm-service.js"

const DEFAULT_ORG = "goodkarma"

export const PUBLISH_STATUSES = [
  "draft",
  "pending_approval",
  "approved",
  "scheduled",
  "publishing",
  "published",
  "failed",
]

export const PUBLISH_PLATFORMS = ["instagram", "facebook", "youtube", "linkedin", "twitter", "tiktok"]

function mapPost(row) {
  return {
    id: row.id,
    contentId: row.content_id,
    title: row.title,
    caption: row.caption || "",
    hashtags: row.hashtags || "",
    mediaUrl: row.media_url,
    platform: row.platform,
    status: row.status,
    scheduledAt: row.scheduled_at,
    publishedAt: row.published_at,
    externalPostId: row.external_post_id,
    failReason: row.fail_reason,
    campaignId: row.campaign_id,
    campaignName: row.campaign_name,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export async function getPublisherOverview(env = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const [metrics] = await sql`
    select
      (select count(*)::int from publish_queue where organization_id = ${org.id}) as total,
      (select count(*)::int from publish_queue where organization_id = ${org.id} and status = 'draft') as drafts,
      (select count(*)::int from publish_queue where organization_id = ${org.id} and status = 'pending_approval') as pending,
      (select count(*)::int from publish_queue where organization_id = ${org.id} and status = 'approved') as approved,
      (select count(*)::int from publish_queue where organization_id = ${org.id} and status = 'scheduled') as scheduled,
      (select count(*)::int from publish_queue where organization_id = ${org.id} and status = 'publishing') as publishing,
      (select count(*)::int from publish_queue where organization_id = ${org.id} and status = 'published') as published,
      (select count(*)::int from publish_queue where organization_id = ${org.id} and status = 'failed') as failed
  `
  return {
    metrics: {
      total: metrics?.total || 0,
      drafts: metrics?.drafts || 0,
      pendingApproval: metrics?.pending || 0,
      approved: metrics?.approved || 0,
      scheduled: metrics?.scheduled || 0,
      publishing: metrics?.publishing || 0,
      published: metrics?.published || 0,
      failed: metrics?.failed || 0,
    },
  }
}

export async function listPublishQueue(env = {}, slug = DEFAULT_ORG, filters = {}) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const status = String(filters.status || "").trim()
  const platform = String(filters.platform || "").trim()
  const q = String(filters.q || "").trim().toLowerCase()

  let rows = await sql`
    select *
    from publish_queue
    where organization_id = ${org.id}
    order by coalesce(scheduled_at, updated_at) desc
    limit 300
  `
  if (status) rows = rows.filter((r) => r.status === status)
  if (platform) rows = rows.filter((r) => r.platform === platform)
  if (q) {
    rows = rows.filter((r) =>
      `${r.title} ${r.caption || ""} ${r.campaign_name || ""} ${r.platform}`
        .toLowerCase()
        .includes(q),
    )
  }
  return { posts: rows.map(mapPost) }
}

export async function listPublishCalendar(env = {}, slug = DEFAULT_ORG, filters = {}) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const from = filters.from ? new Date(filters.from) : null
  const to = filters.to ? new Date(filters.to) : null

  let rows = await sql`
    select *
    from publish_queue
    where organization_id = ${org.id}
      and scheduled_at is not null
    order by scheduled_at asc
    limit 500
  `
  if (from && !Number.isNaN(+from)) {
    rows = rows.filter((r) => r.scheduled_at && new Date(r.scheduled_at) >= from)
  }
  if (to && !Number.isNaN(+to)) {
    rows = rows.filter((r) => r.scheduled_at && new Date(r.scheduled_at) <= to)
  }
  return { posts: rows.map(mapPost) }
}

export async function createPublishItem(env = {}, payload = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const title = String(payload.title || "").trim()
  if (!title) throw Object.assign(new Error("title is required"), { status: 400 })

  const platform = String(payload.platform || "instagram").trim().toLowerCase()
  if (!PUBLISH_PLATFORMS.includes(platform)) {
    throw Object.assign(new Error("Unsupported platform"), { status: 400 })
  }

  let status = String(payload.status || "draft").trim()
  if (!PUBLISH_STATUSES.includes(status)) status = "draft"

  const scheduledAt = payload.scheduledAt || payload.scheduled_at || null
  if (scheduledAt && status === "draft") status = "scheduled"
  if (scheduledAt && status === "approved") status = "scheduled"

  const contentId = payload.contentId || payload.content_id || null
  const caption = String(payload.caption || "").trim()
  const hashtags = String(payload.hashtags || "").trim()
  const mediaUrl = String(payload.mediaUrl || payload.media_url || "").trim() || null
  const campaignId = String(payload.campaignId || payload.campaign_id || "").trim() || null
  const campaignName = String(payload.campaignName || payload.campaign_name || "").trim() || null
  const createdBy = String(payload.createdBy || payload.created_by || "").trim() || null

  const rows = await sql`
    insert into publish_queue (
      organization_id, content_id, title, caption, hashtags, media_url,
      platform, status, scheduled_at, campaign_id, campaign_name, created_by
    ) values (
      ${org.id}, ${contentId}, ${title}, ${caption}, ${hashtags}, ${mediaUrl},
      ${platform}, ${status}, ${scheduledAt}, ${campaignId}, ${campaignName}, ${createdBy}
    )
    returning *
  `
  return { post: mapPost(rows[0]) }
}

export async function enqueueFromContent(env = {}, contentId, payload = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  if (!contentId) throw Object.assign(new Error("contentId is required"), { status: 400 })

  const items = await sql`
    select * from content_items
    where organization_id = ${org.id} and id = ${contentId}
    limit 1
  `
  const item = items[0]
  if (!item) throw Object.assign(new Error("Content item not found"), { status: 404 })
  if (!["approved", "ready_to_publish"].includes(item.approval_status)) {
    throw Object.assign(new Error("Only approved / ready-to-publish content can be queued"), { status: 400 })
  }

  const versions = await sql`
    select * from content_versions
    where content_id = ${item.id}
    order by version_number desc
    limit 1
  `
  const latest = versions[0]
  return createPublishItem(
    env,
    {
      contentId: item.id,
      title: item.title,
      caption: latest?.caption || "",
      hashtags: latest?.hashtags || "",
      mediaUrl: latest?.media_url || null,
      platform: payload.platform || item.platform || "instagram",
      campaignName: item.campaign_name,
      scheduledAt: payload.scheduledAt || payload.scheduled_at || null,
      status: payload.scheduledAt || payload.scheduled_at ? "scheduled" : "approved",
      createdBy: payload.createdBy || item.assigned_to,
    },
    slug,
  )
}

export async function updatePublishItem(env = {}, id, payload = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  if (!id) throw Object.assign(new Error("id is required"), { status: 400 })

  const existing = await sql`
    select * from publish_queue
    where organization_id = ${org.id} and id = ${id}
    limit 1
  `
  const cur = existing[0]
  if (!cur) throw Object.assign(new Error("Post not found"), { status: 404 })

  const title = payload.title != null ? String(payload.title).trim() : cur.title
  const caption = payload.caption != null ? String(payload.caption) : cur.caption
  const hashtags = payload.hashtags != null ? String(payload.hashtags) : cur.hashtags
  const mediaUrl =
    payload.mediaUrl != null || payload.media_url != null
      ? String(payload.mediaUrl || payload.media_url || "").trim() || null
      : cur.media_url
  const platform = payload.platform != null ? String(payload.platform).trim().toLowerCase() : cur.platform
  const campaignName =
    payload.campaignName != null || payload.campaign_name != null
      ? String(payload.campaignName || payload.campaign_name || "").trim() || null
      : cur.campaign_name
  const scheduledAt =
    payload.scheduledAt !== undefined || payload.scheduled_at !== undefined
      ? payload.scheduledAt || payload.scheduled_at || null
      : cur.scheduled_at

  let status = payload.status != null ? String(payload.status).trim() : cur.status
  if (!PUBLISH_STATUSES.includes(status)) status = cur.status

  if (scheduledAt && ["draft", "approved", "pending_approval"].includes(status) && payload.status == null) {
    status = "scheduled"
  }

  const rows = await sql`
    update publish_queue set
      title = ${title},
      caption = ${caption},
      hashtags = ${hashtags},
      media_url = ${mediaUrl},
      platform = ${platform},
      campaign_name = ${campaignName},
      scheduled_at = ${scheduledAt},
      status = ${status},
      fail_reason = ${payload.failReason || payload.fail_reason || (status === "failed" ? cur.fail_reason : null)},
      updated_at = now()
    where organization_id = ${org.id} and id = ${id}
    returning *
  `
  return { post: mapPost(rows[0]) }
}

export async function setPublishStatus(env = {}, id, nextStatus, payload = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  if (!id) throw Object.assign(new Error("id is required"), { status: 400 })
  const status = String(nextStatus || "").trim()
  if (!PUBLISH_STATUSES.includes(status)) {
    throw Object.assign(new Error("Invalid status"), { status: 400 })
  }

  const existing = await sql`
    select * from publish_queue
    where organization_id = ${org.id} and id = ${id}
    limit 1
  `
  if (!existing[0]) throw Object.assign(new Error("Post not found"), { status: 404 })

  let publishedAt = existing[0].published_at
  let externalPostId = existing[0].external_post_id
  let failReason = existing[0].fail_reason
  let scheduledAt = existing[0].scheduled_at

  if (status === "scheduled") {
    scheduledAt = payload.scheduledAt || payload.scheduled_at || scheduledAt
    if (!scheduledAt) {
      throw Object.assign(new Error("scheduledAt is required to schedule"), { status: 400 })
    }
  }
  if (status === "publishing") {
    // transitional — caller/UI can then mark published/failed
  }
  if (status === "published") {
    publishedAt = new Date().toISOString()
    externalPostId = payload.externalPostId || `sim_${randomUUID().slice(0, 8)}`
    failReason = null
  }
  if (status === "failed") {
    failReason = String(payload.failReason || payload.fail_reason || "Publish failed").trim()
  }
  if (status === "draft" || status === "pending_approval" || status === "approved") {
    // keep schedule unless cleared
    if (payload.clearSchedule) scheduledAt = null
  }

  const rows = await sql`
    update publish_queue set
      status = ${status},
      scheduled_at = ${scheduledAt},
      published_at = ${publishedAt},
      external_post_id = ${externalPostId},
      fail_reason = ${failReason},
      updated_at = now()
    where organization_id = ${org.id} and id = ${id}
    returning *
  `
  return { post: mapPost(rows[0]) }
}

export async function publishNow(env = {}, id, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const existing = await sql`
    select * from publish_queue
    where organization_id = ${org.id} and id = ${id}
    limit 1
  `
  const cur = existing[0]
  if (!cur) throw Object.assign(new Error("Post not found"), { status: 404 })
  if (!["approved", "scheduled", "failed"].includes(cur.status)) {
    throw Object.assign(new Error("Post must be approved, scheduled, or failed to publish"), { status: 400 })
  }

  await sql`
    update publish_queue set status = 'publishing', updated_at = now()
    where id = ${id} and organization_id = ${org.id}
  `

  // Simulated publish (real network connectors later)
  const externalPostId = `sim_${randomUUID().slice(0, 8)}`
  const rows = await sql`
    update publish_queue set
      status = 'published',
      published_at = now(),
      external_post_id = ${externalPostId},
      fail_reason = null,
      updated_at = now()
    where id = ${id} and organization_id = ${org.id}
    returning *
  `
  return { post: mapPost(rows[0]), message: "Published (simulated)" }
}
