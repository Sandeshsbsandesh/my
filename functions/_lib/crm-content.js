import { sqlClient } from "./crm-db.js"
import { ensureTenant } from "./crm-service.js"

const DEFAULT_ORG = "goodkarma"

export const CONTENT_TYPES = [
  "social_post",
  "carousel",
  "reel",
  "story",
  "caption",
  "blog",
  "ad_creative",
]

export const APPROVAL_STATUSES = ["draft", "pending_approval", "changes_requested", "approved", "ready_to_publish"]

function mapVersion(row) {
  return {
    id: row.id,
    contentId: row.content_id,
    versionNumber: row.version_number,
    caption: row.caption || "",
    hashtags: row.hashtags || "",
    mediaUrl: row.media_url,
    notes: row.notes || "",
    createdBy: row.created_by,
    createdAt: row.created_at,
  }
}

function mapItem(row, version = null) {
  return {
    id: row.id,
    title: row.title,
    brandName: row.brand_name,
    campaignId: row.campaign_id,
    campaignName: row.campaign_name,
    contentType: row.content_type,
    platform: row.platform,
    assignedTo: row.assigned_to,
    currentVersion: row.current_version,
    approvalStatus: row.approval_status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    latest: version,
  }
}

export async function getContentStudioOverview(env = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const [metrics] = await sql`
    select
      (select count(*)::int from content_items where organization_id = ${org.id}) as total,
      (select count(*)::int from content_items where organization_id = ${org.id} and approval_status = 'draft') as drafts,
      (select count(*)::int from content_items where organization_id = ${org.id} and approval_status = 'pending_approval') as pending,
      (select count(*)::int from content_items where organization_id = ${org.id} and approval_status = 'ready_to_publish') as ready,
      (select count(*)::int from content_items where organization_id = ${org.id} and approval_status = 'approved') as approved
  `
  return {
    metrics: {
      total: metrics?.total || 0,
      drafts: metrics?.drafts || 0,
      pendingApprovals: metrics?.pending || 0,
      readyToPublish: metrics?.ready || 0,
      approved: metrics?.approved || 0,
    },
  }
}

export async function listContentItems(env = {}, slug = DEFAULT_ORG, filters = {}) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const status = String(filters.status || "").trim()
  const type = String(filters.type || "").trim()
  const q = String(filters.q || "").trim().toLowerCase()

  let rows = await sql`
    select *
    from content_items
    where organization_id = ${org.id}
    order by updated_at desc
    limit 200
  `
  if (status) rows = rows.filter((r) => r.approval_status === status)
  if (type) rows = rows.filter((r) => r.content_type === type)
  if (q) {
    rows = rows.filter((r) =>
      `${r.title} ${r.campaign_name || ""} ${r.brand_name || ""} ${r.assigned_to || ""}`
        .toLowerCase()
        .includes(q),
    )
  }

  const items = []
  for (const row of rows) {
    const versions = await sql`
      select * from content_versions
      where content_id = ${row.id}
      order by version_number desc
      limit 1
    `
    items.push(mapItem(row, versions[0] ? mapVersion(versions[0]) : null))
  }
  return { items }
}

export async function getContentItem(env = {}, id, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const rows = await sql`
    select * from content_items
    where organization_id = ${org.id} and id = ${id}
    limit 1
  `
  if (!rows[0]) throw Object.assign(new Error("Content not found"), { status: 404 })
  const versions = await sql`
    select * from content_versions
    where content_id = ${id}
    order by version_number asc
  `
  return {
    item: mapItem(rows[0]),
    versions: versions.map(mapVersion),
  }
}

export async function createContentItem(env = {}, payload = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const title = String(payload.title || "").trim()
  if (!title) throw Object.assign(new Error("Title is required"), { status: 400 })

  const contentType = String(payload.contentType || payload.content_type || "social_post").trim()
  if (!CONTENT_TYPES.includes(contentType)) {
    throw Object.assign(new Error("Invalid content type"), { status: 400 })
  }

  const [item] = await sql`
    insert into content_items (
      organization_id, title, brand_name, campaign_id, campaign_name, content_type,
      platform, assigned_to, current_version, approval_status
    ) values (
      ${org.id},
      ${title},
      ${String(payload.brandName || payload.brand_name || "").trim() || null},
      ${String(payload.campaignId || payload.campaign_id || "").trim() || null},
      ${String(payload.campaignName || payload.campaign_name || "").trim() || null},
      ${contentType},
      ${String(payload.platform || "").trim() || null},
      ${String(payload.assignedTo || payload.assigned_to || "").trim() || null},
      1,
      ${String(payload.approvalStatus || "draft")}
    )
    returning *
  `

  const [version] = await sql`
    insert into content_versions (
      organization_id, content_id, version_number, caption, hashtags, media_url, notes, created_by
    ) values (
      ${org.id},
      ${item.id},
      1,
      ${String(payload.caption || "")},
      ${String(payload.hashtags || "")},
      ${String(payload.mediaUrl || payload.media_url || "").trim() || null},
      ${String(payload.notes || "").trim() || null},
      ${String(payload.createdBy || payload.assignedTo || "studio").trim() || null}
    )
    returning *
  `

  return { item: mapItem(item, mapVersion(version)), version: mapVersion(version) }
}

/**
 * Edit creates a NEW version. Approved content is never overwritten in place.
 * If current status is approved/ready, new version moves status back to pending_approval or draft.
 */
export async function reviseContentItem(env = {}, id, payload = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const existing = await sql`
    select * from content_items
    where organization_id = ${org.id} and id = ${id}
    limit 1
  `
  if (!existing[0]) throw Object.assign(new Error("Content not found"), { status: 404 })
  const cur = existing[0]

  const latest = await sql`
    select * from content_versions
    where content_id = ${id}
    order by version_number desc
    limit 1
  `
  const prev = latest[0]
  const nextVersion = (cur.current_version || 1) + 1

  const [version] = await sql`
    insert into content_versions (
      organization_id, content_id, version_number, caption, hashtags, media_url, notes, created_by
    ) values (
      ${org.id},
      ${id},
      ${nextVersion},
      ${payload.caption != null ? String(payload.caption) : prev?.caption || ""},
      ${payload.hashtags != null ? String(payload.hashtags) : prev?.hashtags || ""},
      ${
        payload.mediaUrl != null || payload.media_url != null
          ? String(payload.mediaUrl || payload.media_url || "").trim() || null
          : prev?.media_url || null
      },
      ${payload.notes != null ? String(payload.notes).trim() || null : prev?.notes || null},
      ${String(payload.createdBy || payload.assignedTo || "studio").trim() || null}
    )
    returning *
  `

  let nextStatus = cur.approval_status
  if (["approved", "ready_to_publish"].includes(cur.approval_status)) {
    nextStatus = "pending_approval"
  } else if (payload.approvalStatus && APPROVAL_STATUSES.includes(String(payload.approvalStatus))) {
    nextStatus = String(payload.approvalStatus)
  }

  const [item] = await sql`
    update content_items set
      title = ${payload.title != null ? String(payload.title).trim() || cur.title : cur.title},
      brand_name = ${
        payload.brandName != null || payload.brand_name != null
          ? String(payload.brandName || payload.brand_name || "").trim() || null
          : cur.brand_name
      },
      campaign_name = ${
        payload.campaignName != null || payload.campaign_name != null
          ? String(payload.campaignName || payload.campaign_name || "").trim() || null
          : cur.campaign_name
      },
      campaign_id = ${
        payload.campaignId != null || payload.campaign_id != null
          ? String(payload.campaignId || payload.campaign_id || "").trim() || null
          : cur.campaign_id
      },
      content_type = ${
        payload.contentType && CONTENT_TYPES.includes(String(payload.contentType))
          ? String(payload.contentType)
          : cur.content_type
      },
      platform = ${
        payload.platform != null ? String(payload.platform).trim() || null : cur.platform
      },
      assigned_to = ${
        payload.assignedTo != null || payload.assigned_to != null
          ? String(payload.assignedTo || payload.assigned_to || "").trim() || null
          : cur.assigned_to
      },
      current_version = ${nextVersion},
      approval_status = ${nextStatus},
      updated_at = now()
    where id = ${id} and organization_id = ${org.id}
    returning *
  `

  return {
    item: mapItem(item, mapVersion(version)),
    version: mapVersion(version),
    message: `Created version ${nextVersion} (previous versions kept)`,
  }
}

export async function setContentApproval(env = {}, id, approvalStatus, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const status = String(approvalStatus || "").trim()
  if (!APPROVAL_STATUSES.includes(status)) {
    throw Object.assign(new Error("Invalid approval status"), { status: 400 })
  }
  const [item] = await sql`
    update content_items set
      approval_status = ${status},
      updated_at = now()
    where organization_id = ${org.id} and id = ${id}
    returning *
  `
  if (!item) throw Object.assign(new Error("Content not found"), { status: 404 })
  const versions = await sql`
    select * from content_versions where content_id = ${id} order by version_number desc limit 1
  `
  return { item: mapItem(item, versions[0] ? mapVersion(versions[0]) : null) }
}

export const CONTENT_TEMPLATES = [
  { key: "ig_static", title: "Instagram static post", contentType: "social_post", platform: "instagram", caption: "Announce your offer with a clear CTA.", hashtags: "#brand #offer" },
  { key: "carousel", title: "Product carousel", contentType: "carousel", platform: "instagram", caption: "Slide 1 hook → benefits → CTA", hashtags: "#carousel #product" },
  { key: "reel", title: "Reel / Short", contentType: "reel", platform: "instagram", caption: "Hook in 1s. Demo. CTA.", hashtags: "#reels #shorts" },
  { key: "story", title: "Story pack", contentType: "story", platform: "instagram", caption: "Poll + swipe-up style CTA", hashtags: "" },
  { key: "caption", title: "Caption + hashtags", contentType: "caption", platform: "instagram", caption: "Write the story first…", hashtags: "#marketing #india" },
  { key: "blog", title: "Blog outline", contentType: "blog", platform: "web", caption: "H1, intro, 3 sections, CTA", hashtags: "" },
  { key: "ad", title: "Ad creative", contentType: "ad_creative", platform: "meta", caption: "Benefit-led headline for paid boost", hashtags: "" },
]
