import { sqlClient } from "./crm-db.js"
import { resolveOrg } from "./crm-service.js"

export async function listStreams(env = {}, slug, orgHint = null) {
  const sql = sqlClient(env)
  const org = orgHint?.id ? orgHint : await resolveOrg(sql, slug)
  const streams = await sql`
    select id, name, description, sort_order, is_active, created_at, updated_at
    from org_streams
    where organization_id = ${org.id}
    order by sort_order asc, created_at asc
  `
  return { org, streams }
}

export async function createStream(env = {}, payload = {}, slug, orgHint = null) {
  const sql = sqlClient(env)
  const org = orgHint?.id ? orgHint : await resolveOrg(sql, slug)
  const name = String(payload.name || "").trim()
  const description = String(payload.description || "").trim()
  const sortOrder = Number.isFinite(Number(payload.sortOrder ?? payload.sort_order))
    ? Number(payload.sortOrder ?? payload.sort_order)
    : 0
  if (!name) throw new Error("Stream name is required")

  const [stream] = await sql`
    insert into org_streams (organization_id, name, description, sort_order, is_active)
    values (${org.id}, ${name}, ${description || null}, ${sortOrder}, true)
    returning id, name, description, sort_order, is_active, created_at, updated_at
  `
  return { org, stream }
}

export async function updateStream(env = {}, streamId, payload = {}, slug, orgHint = null) {
  const sql = sqlClient(env)
  const org = orgHint?.id ? orgHint : await resolveOrg(sql, slug)
  const id = String(streamId || "").trim()
  if (!id) throw new Error("stream id required")

  const existing = await sql`
    select id from org_streams where organization_id = ${org.id} and id = ${id} limit 1
  `
  if (!existing[0]) throw new Error("Stream not found")

  const name = payload.name != null ? String(payload.name).trim() : null
  const description = payload.description != null ? String(payload.description).trim() : null
  const sortOrder =
    payload.sortOrder != null || payload.sort_order != null
      ? Number(payload.sortOrder ?? payload.sort_order)
      : null
  const isActive =
    payload.isActive != null || payload.is_active != null
      ? Boolean(payload.isActive ?? payload.is_active)
      : null

  if (name !== null && !name) throw new Error("Stream name cannot be empty")

  const [stream] = await sql`
    update org_streams
    set
      name = coalesce(${name}, name),
      description = case when ${description !== null} then ${description || null} else description end,
      sort_order = coalesce(${sortOrder}, sort_order),
      is_active = coalesce(${isActive}, is_active),
      updated_at = now()
    where id = ${id} and organization_id = ${org.id}
    returning id, name, description, sort_order, is_active, created_at, updated_at
  `
  return { org, stream }
}

export async function deleteStream(env = {}, streamId, slug, orgHint = null) {
  const sql = sqlClient(env)
  const org = orgHint?.id ? orgHint : await resolveOrg(sql, slug)
  const id = String(streamId || "").trim()
  if (!id) throw new Error("stream id required")

  // Leads keep stream_id null via ON DELETE SET NULL
  const deleted = await sql`
    delete from org_streams
    where organization_id = ${org.id} and id = ${id}
    returning id
  `
  if (!deleted[0]) throw new Error("Stream not found")
  return { org, deleted: true, id }
}
