import { sqlClient } from "./crm-db.js"
import { ensureTenant } from "./crm-service.js"

const DEFAULT_ORG = "goodkarma"

export const DESIGN_TYPES = [
  "visiting_cards",
  "brochures",
  "flyers",
  "posters",
  "banners",
  "invitations",
  "stationery",
  "packaging",
]

export const DESIGN_APPROVAL_STATUSES = [
  "requested",
  "in_design",
  "pending_approval",
  "changes_requested",
  "approved",
  "archived",
]

export const PRINT_ORDER_STATUSES = [
  "draft",
  "confirmed",
  "with_vendor",
  "production",
  "quality_check",
  "dispatch",
  "delivered",
  "cancelled",
]

export const DESIGN_TYPE_LABELS = {
  visiting_cards: "Visiting Cards",
  brochures: "Brochures",
  flyers: "Flyers",
  posters: "Posters",
  banners: "Banners",
  invitations: "Invitations",
  stationery: "Business Stationery",
  packaging: "Packaging Designs",
}

function num(v, fallback = 0) {
  const n = Number(v)
  return Number.isFinite(n) ? n : fallback
}

function mapVersion(row) {
  return {
    id: row.id,
    designId: row.design_id,
    versionNumber: row.version_number,
    artworkUrl: row.artwork_url,
    previewNotes: row.preview_notes || "",
    createdBy: row.created_by,
    createdAt: row.created_at,
  }
}

function mapDesign(row, version = null, orderCount = 0) {
  return {
    id: row.id,
    title: row.title,
    designType: row.design_type,
    brandName: row.brand_name,
    clientName: row.client_name,
    campaignId: row.campaign_id,
    campaignName: row.campaign_name,
    assignedDesigner: row.assigned_designer,
    currentVersion: row.current_version,
    approvalStatus: row.approval_status,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    latest: version,
    printOrderCount: orderCount,
  }
}

function mapVendor(row) {
  return {
    id: row.id,
    name: row.name,
    contactName: row.contact_name,
    email: row.email,
    phone: row.phone,
    city: row.city,
    notes: row.notes,
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function mapOrder(row) {
  return {
    id: row.id,
    designId: row.design_id,
    designTitle: row.design_title || null,
    designType: row.design_type || null,
    brandName: row.brand_name,
    vendorId: row.vendor_id,
    vendorName: row.vendor_name || null,
    quantity: num(row.quantity, 1),
    paperType: row.paper_type,
    sizeLabel: row.size_label,
    finishing: row.finishing,
    unitCostInr: num(row.unit_cost_inr),
    totalAmountInr: num(row.total_amount_inr),
    deliveryDate: row.delivery_date,
    trackingCode: row.tracking_code,
    orderStatus: row.order_status,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export async function getDesignPrintOverview(env = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const [m] = await sql`
    select
      (select count(*)::int from design_projects where organization_id = ${org.id} and approval_status <> 'archived') as designs,
      (select count(*)::int from design_projects where organization_id = ${org.id} and approval_status = 'pending_approval') as pending_approval,
      (select count(*)::int from design_projects where organization_id = ${org.id} and approval_status = 'approved') as approved,
      (select count(*)::int from print_orders where organization_id = ${org.id} and order_status <> 'cancelled') as orders,
      (select count(*)::int from print_orders where organization_id = ${org.id} and order_status in ('production','quality_check','with_vendor')) as in_production,
      (select count(*)::int from print_orders where organization_id = ${org.id} and order_status = 'delivered') as delivered,
      (select coalesce(sum(total_amount_inr),0)::float from print_orders where organization_id = ${org.id} and order_status <> 'cancelled') as order_value,
      (select count(*)::int from print_vendors where organization_id = ${org.id} and is_active = true) as vendors
  `
  return {
    metrics: {
      designs: m?.designs || 0,
      pendingApproval: m?.pending_approval || 0,
      approved: m?.approved || 0,
      orders: m?.orders || 0,
      inProduction: m?.in_production || 0,
      delivered: m?.delivered || 0,
      orderValue: num(m?.order_value),
      vendors: m?.vendors || 0,
    },
  }
}

export async function listDesignProjects(env = {}, slug = DEFAULT_ORG, filters = {}) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const type = String(filters.type || "").trim()
  const status = String(filters.status || "").trim()
  const q = String(filters.q || "").trim().toLowerCase()

  let rows = await sql`
    select * from design_projects
    where organization_id = ${org.id}
    order by updated_at desc
    limit 200
  `
  if (type) rows = rows.filter((r) => r.design_type === type)
  if (status) rows = rows.filter((r) => r.approval_status === status)
  if (q) {
    rows = rows.filter((r) =>
      `${r.title} ${r.brand_name || ""} ${r.client_name || ""} ${r.assigned_designer || ""}`
        .toLowerCase()
        .includes(q),
    )
  }

  const designs = []
  for (const row of rows) {
    const versions = await sql`
      select * from design_versions
      where design_id = ${row.id}
      order by version_number desc
      limit 1
    `
    const [counts] = await sql`
      select count(*)::int as n from print_orders where design_id = ${row.id}
    `
    designs.push(mapDesign(row, versions[0] ? mapVersion(versions[0]) : null, counts?.n || 0))
  }
  return { designs }
}

export async function getDesignProject(env = {}, id, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const rows = await sql`
    select * from design_projects
    where organization_id = ${org.id} and id = ${id}
    limit 1
  `
  if (!rows[0]) throw Object.assign(new Error("Design project not found"), { status: 404 })
  const versions = await sql`
    select * from design_versions
    where design_id = ${id}
    order by version_number desc
  `
  const orders = await sql`
    select o.*, v.name as vendor_name
    from print_orders o
    left join print_vendors v on v.id = o.vendor_id
    where o.design_id = ${id}
    order by o.updated_at desc
  `
  return {
    design: mapDesign(rows[0], versions[0] ? mapVersion(versions[0]) : null, orders.length),
    versions: versions.map(mapVersion),
    orders: orders.map(mapOrder),
  }
}

export async function createDesignProject(env = {}, payload = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const title = String(payload.title || "").trim()
  if (!title) throw Object.assign(new Error("title is required"), { status: 400 })

  let designType = String(payload.designType || payload.design_type || "visiting_cards").trim()
  if (!DESIGN_TYPES.includes(designType)) designType = "visiting_cards"

  const artworkUrl = String(payload.artworkUrl || payload.artwork_url || "").trim() || null
  const previewNotes = String(payload.previewNotes || payload.preview_notes || payload.notes || "").trim()
  const createdBy = String(payload.assignedDesigner || payload.assigned_designer || payload.createdBy || "").trim() || null

  const rows = await sql`
    insert into design_projects (
      organization_id, title, design_type, brand_name, client_name,
      campaign_id, campaign_name, assigned_designer, approval_status, notes
    ) values (
      ${org.id},
      ${title},
      ${designType},
      ${String(payload.brandName || payload.brand_name || "").trim() || null},
      ${String(payload.clientName || payload.client_name || "").trim() || null},
      ${String(payload.campaignId || payload.campaign_id || "").trim() || null},
      ${String(payload.campaignName || payload.campaign_name || "").trim() || null},
      ${createdBy},
      'requested',
      ${String(payload.notes || "").trim() || null}
    )
    returning *
  `
  const design = rows[0]
  await sql`
    insert into design_versions (
      organization_id, design_id, version_number, artwork_url, preview_notes, created_by
    ) values (
      ${org.id}, ${design.id}, 1, ${artworkUrl}, ${previewNotes}, ${createdBy}
    )
  `
  return getDesignProject(env, design.id, slug)
}

/** Non-destructive revise — never overwrite approved artwork in place */
export async function reviseDesignProject(env = {}, id, payload = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const existing = await sql`
    select * from design_projects where organization_id = ${org.id} and id = ${id} limit 1
  `
  const cur = existing[0]
  if (!cur) throw Object.assign(new Error("Design project not found"), { status: 404 })

  const nextVersion = num(cur.current_version, 1) + 1
  const artworkUrl = String(payload.artworkUrl || payload.artwork_url || "").trim() || null
  const previewNotes = String(payload.previewNotes || payload.preview_notes || payload.notes || "").trim()
  const createdBy = String(payload.createdBy || payload.created_by || cur.assigned_designer || "").trim() || null

  await sql`
    insert into design_versions (
      organization_id, design_id, version_number, artwork_url, preview_notes, created_by
    ) values (
      ${org.id}, ${id}, ${nextVersion}, ${artworkUrl}, ${previewNotes}, ${createdBy}
    )
  `

  let status = cur.approval_status
  if (["approved", "pending_approval"].includes(status)) status = "changes_requested"
  if (status === "requested") status = "in_design"

  await sql`
    update design_projects set
      current_version = ${nextVersion},
      approval_status = ${status},
      assigned_designer = coalesce(${createdBy}, assigned_designer),
      updated_at = now()
    where id = ${id} and organization_id = ${org.id}
  `

  return {
    ...(await getDesignProject(env, id, slug)),
    message: `Version ${nextVersion} created — previous artwork kept`,
  }
}

export async function setDesignApproval(env = {}, id, nextStatus, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const status = String(nextStatus || "").trim()
  if (!DESIGN_APPROVAL_STATUSES.includes(status)) {
    throw Object.assign(new Error("Invalid approval status"), { status: 400 })
  }
  const rows = await sql`
    update design_projects set
      approval_status = ${status},
      updated_at = now()
    where organization_id = ${org.id} and id = ${id}
    returning *
  `
  if (!rows[0]) throw Object.assign(new Error("Design project not found"), { status: 404 })
  return getDesignProject(env, id, slug)
}

export async function listPrintVendors(env = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const rows = await sql`
    select * from print_vendors
    where organization_id = ${org.id}
    order by updated_at desc
    limit 100
  `
  return { vendors: rows.map(mapVendor) }
}

export async function createPrintVendor(env = {}, payload = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const name = String(payload.name || "").trim()
  if (!name) throw Object.assign(new Error("vendor name is required"), { status: 400 })
  const rows = await sql`
    insert into print_vendors (
      organization_id, name, contact_name, email, phone, city, notes
    ) values (
      ${org.id},
      ${name},
      ${String(payload.contactName || payload.contact_name || "").trim() || null},
      ${String(payload.email || "").trim() || null},
      ${String(payload.phone || "").trim() || null},
      ${String(payload.city || "").trim() || null},
      ${String(payload.notes || "").trim() || null}
    )
    returning *
  `
  return { vendor: mapVendor(rows[0]) }
}

export async function listPrintOrders(env = {}, slug = DEFAULT_ORG, filters = {}) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const status = String(filters.status || "").trim()
  const designId = String(filters.designId || filters.design_id || "").trim()

  let rows = await sql`
    select o.*,
      d.title as design_title,
      d.design_type as design_type,
      v.name as vendor_name
    from print_orders o
    join design_projects d on d.id = o.design_id
    left join print_vendors v on v.id = o.vendor_id
    where o.organization_id = ${org.id}
    order by o.updated_at desc
    limit 200
  `
  if (status) rows = rows.filter((r) => r.order_status === status)
  if (designId) rows = rows.filter((r) => r.design_id === designId)
  return { orders: rows.map(mapOrder) }
}

export async function createPrintOrder(env = {}, payload = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const designId = payload.designId || payload.design_id
  if (!designId) throw Object.assign(new Error("designId is required"), { status: 400 })

  const designs = await sql`
    select * from design_projects
    where organization_id = ${org.id} and id = ${designId}
    limit 1
  `
  const design = designs[0]
  if (!design) throw Object.assign(new Error("Design project not found"), { status: 404 })
  if (design.approval_status !== "approved") {
    throw Object.assign(new Error("Only approved designs can create print orders"), { status: 400 })
  }

  const quantity = Math.max(1, Math.floor(num(payload.quantity, 1)))
  const unitCost = num(payload.unitCostInr ?? payload.unit_cost_inr ?? payload.unitCost, 0)
  const total =
    payload.totalAmountInr != null || payload.total_amount_inr != null
      ? num(payload.totalAmountInr ?? payload.total_amount_inr)
      : unitCost * quantity

  const tracking = `ZX${Math.floor(10000 + Math.random() * 90000)}`

  const rows = await sql`
    insert into print_orders (
      organization_id, design_id, brand_name, vendor_id, quantity,
      paper_type, size_label, finishing, unit_cost_inr, total_amount_inr,
      delivery_date, tracking_code, order_status, notes
    ) values (
      ${org.id},
      ${designId},
      ${String(payload.brandName || payload.brand_name || design.brand_name || "").trim() || null},
      ${payload.vendorId || payload.vendor_id || null},
      ${quantity},
      ${String(payload.paperType || payload.paper_type || "").trim() || null},
      ${String(payload.sizeLabel || payload.size_label || payload.size || "").trim() || null},
      ${String(payload.finishing || "").trim() || null},
      ${unitCost},
      ${total},
      ${payload.deliveryDate || payload.delivery_date || null},
      ${tracking},
      'draft',
      ${String(payload.notes || "").trim() || null}
    )
    returning *
  `
  return { order: mapOrder({ ...rows[0], design_title: design.title, design_type: design.design_type }) }
}

export async function setPrintOrderStatus(env = {}, id, nextStatus, payload = {}, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const status = String(nextStatus || "").trim()
  if (!PRINT_ORDER_STATUSES.includes(status)) {
    throw Object.assign(new Error("Invalid order status"), { status: 400 })
  }

  const existing = await sql`
    select * from print_orders where organization_id = ${org.id} and id = ${id} limit 1
  `
  if (!existing[0]) throw Object.assign(new Error("Print order not found"), { status: 404 })

  const rows = await sql`
    update print_orders set
      order_status = ${status},
      vendor_id = coalesce(${payload.vendorId || payload.vendor_id || null}, vendor_id),
      delivery_date = coalesce(${payload.deliveryDate || payload.delivery_date || null}, delivery_date),
      tracking_code = coalesce(${payload.trackingCode || payload.tracking_code || null}, tracking_code),
      notes = coalesce(${payload.notes != null ? String(payload.notes) : null}, notes),
      updated_at = now()
    where organization_id = ${org.id} and id = ${id}
    returning *
  `

  const joined = await sql`
    select o.*, d.title as design_title, d.design_type, v.name as vendor_name
    from print_orders o
    join design_projects d on d.id = o.design_id
    left join print_vendors v on v.id = o.vendor_id
    where o.id = ${rows[0].id}
    limit 1
  `
  return { order: mapOrder(joined[0]) }
}

/** Advance along the production workflow one step */
export async function advancePrintOrder(env = {}, id, slug = DEFAULT_ORG) {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const existing = await sql`
    select * from print_orders where organization_id = ${org.id} and id = ${id} limit 1
  `
  const cur = existing[0]
  if (!cur) throw Object.assign(new Error("Print order not found"), { status: 404 })

  const flow = ["draft", "confirmed", "with_vendor", "production", "quality_check", "dispatch", "delivered"]
  const idx = flow.indexOf(cur.order_status)
  if (idx < 0 || idx >= flow.length - 1) {
    throw Object.assign(new Error("Order cannot advance from current status"), { status: 400 })
  }
  if (flow[idx + 1] === "with_vendor" && !cur.vendor_id) {
    throw Object.assign(new Error("Assign a vendor before sending to vendor"), { status: 400 })
  }
  return setPrintOrderStatus(env, id, flow[idx + 1], {}, slug)
}
