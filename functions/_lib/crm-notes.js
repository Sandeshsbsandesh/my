import { sqlClient } from "./crm-db.js"
import { resolveOrg } from "./crm-service.js"

const COLORS = new Set(["yellow", "peach", "mint", "lilac", "cream", "sky"])

function normalizeColor(value) {
  const c = String(value || "yellow").trim().toLowerCase()
  return COLORS.has(c) ? c : "yellow"
}

export async function getNotepad(env = {}, slug, orgHint = null) {
  const sql = sqlClient(env)
  const org = orgHint?.id ? orgHint : await resolveOrg(sql, slug)

  const settingsRows = await sql`
    select sticky_enabled, updated_at
    from org_notepad_settings
    where organization_id = ${org.id}
    limit 1
  `
  const stickyEnabled = settingsRows[0] ? Boolean(settingsRows[0].sticky_enabled) : true

  let scratchRows = await sql`
    select id, kind, title, body, color, is_sticky, is_active, sort_order, created_at, updated_at
    from org_notepad_notes
    where organization_id = ${org.id} and kind = 'scratch'
    limit 1
  `
  if (!scratchRows[0]) {
    try {
      scratchRows = await sql`
        insert into org_notepad_notes (organization_id, kind, title, body, is_sticky, is_active)
        values (${org.id}, 'scratch', 'Scratch pad', '', false, true)
        returning id, kind, title, body, color, is_sticky, is_active, sort_order, created_at, updated_at
      `
    } catch {
      scratchRows = await sql`
        select id, kind, title, body, color, is_sticky, is_active, sort_order, created_at, updated_at
        from org_notepad_notes
        where organization_id = ${org.id} and kind = 'scratch'
        limit 1
      `
    }
  }

  const notes = await sql`
    select id, kind, title, body, color, is_sticky, is_active, sort_order, created_at, updated_at
    from org_notepad_notes
    where organization_id = ${org.id} and kind = 'sticky'
    order by sort_order asc, updated_at desc
  `

  return {
    org,
    stickyEnabled,
    scratch: scratchRows[0] || null,
    notes,
  }
}

export async function updateNotepadSettings(env = {}, payload = {}, slug, orgHint = null) {
  const sql = sqlClient(env)
  const org = orgHint?.id ? orgHint : await resolveOrg(sql, slug)
  const stickyEnabled =
    payload.stickyEnabled != null || payload.sticky_enabled != null
      ? Boolean(payload.stickyEnabled ?? payload.sticky_enabled)
      : true

  const [settings] = await sql`
    insert into org_notepad_settings (organization_id, sticky_enabled, updated_at)
    values (${org.id}, ${stickyEnabled}, now())
    on conflict (organization_id) do update set
      sticky_enabled = excluded.sticky_enabled,
      updated_at = now()
    returning sticky_enabled, updated_at
  `
  return { org, stickyEnabled: Boolean(settings.sticky_enabled), settings }
}

export async function saveScratch(env = {}, payload = {}, slug, orgHint = null) {
  const sql = sqlClient(env)
  const org = orgHint?.id ? orgHint : await resolveOrg(sql, slug)
  const body = String(payload.body ?? "")
  const title = String(payload.title || "Scratch pad").trim() || "Scratch pad"

  const existing = await sql`
    select id from org_notepad_notes
    where organization_id = ${org.id} and kind = 'scratch'
    limit 1
  `

  if (existing[0]) {
    const [scratch] = await sql`
      update org_notepad_notes
      set title = ${title}, body = ${body}, updated_at = now()
      where id = ${existing[0].id} and organization_id = ${org.id}
      returning id, kind, title, body, color, is_sticky, is_active, sort_order, created_at, updated_at
    `
    return { org, scratch }
  }

  const [scratch] = await sql`
    insert into org_notepad_notes (organization_id, kind, title, body, is_sticky, is_active)
    values (${org.id}, 'scratch', ${title}, ${body}, false, true)
    returning id, kind, title, body, color, is_sticky, is_active, sort_order, created_at, updated_at
  `
  return { org, scratch }
}

export async function createNote(env = {}, payload = {}, slug, orgHint = null) {
  const sql = sqlClient(env)
  const org = orgHint?.id ? orgHint : await resolveOrg(sql, slug)
  const title = String(payload.title || "").trim()
  const body = String(payload.body || "").trim()
  const color = normalizeColor(payload.color)
  const isSticky =
    payload.isSticky != null || payload.is_sticky != null
      ? Boolean(payload.isSticky ?? payload.is_sticky)
      : true
  const isActive =
    payload.isActive != null || payload.is_active != null
      ? Boolean(payload.isActive ?? payload.is_active)
      : true
  const sortOrder = Number.isFinite(Number(payload.sortOrder ?? payload.sort_order))
    ? Number(payload.sortOrder ?? payload.sort_order)
    : 0

  if (!title && !body) throw new Error("Note title or body is required")

  const [note] = await sql`
    insert into org_notepad_notes (
      organization_id, kind, title, body, color, is_sticky, is_active, sort_order
    ) values (
      ${org.id}, 'sticky', ${title || null}, ${body}, ${color}, ${isSticky}, ${isActive}, ${sortOrder}
    )
    returning id, kind, title, body, color, is_sticky, is_active, sort_order, created_at, updated_at
  `
  return { org, note }
}

export async function updateNote(env = {}, noteId, payload = {}, slug, orgHint = null) {
  const sql = sqlClient(env)
  const org = orgHint?.id ? orgHint : await resolveOrg(sql, slug)
  const id = String(noteId || "").trim()
  if (!id) throw new Error("note id required")

  const existing = await sql`
    select id, kind from org_notepad_notes
    where organization_id = ${org.id} and id = ${id}
    limit 1
  `
  if (!existing[0]) throw new Error("Note not found")
  if (existing[0].kind === "scratch") {
    return saveScratch(env, payload, slug, org)
  }

  const title = payload.title != null ? String(payload.title).trim() : null
  const body = payload.body != null ? String(payload.body) : null
  const color = payload.color != null ? normalizeColor(payload.color) : null
  const isSticky =
    payload.isSticky != null || payload.is_sticky != null
      ? Boolean(payload.isSticky ?? payload.is_sticky)
      : null
  const isActive =
    payload.isActive != null || payload.is_active != null
      ? Boolean(payload.isActive ?? payload.is_active)
      : null
  const sortOrder =
    payload.sortOrder != null || payload.sort_order != null
      ? Number(payload.sortOrder ?? payload.sort_order)
      : null

  const [note] = await sql`
    update org_notepad_notes
    set
      title = case when ${title !== null} then ${title || null} else title end,
      body = coalesce(${body}, body),
      color = coalesce(${color}, color),
      is_sticky = coalesce(${isSticky}, is_sticky),
      is_active = coalesce(${isActive}, is_active),
      sort_order = coalesce(${sortOrder}, sort_order),
      updated_at = now()
    where id = ${id} and organization_id = ${org.id}
    returning id, kind, title, body, color, is_sticky, is_active, sort_order, created_at, updated_at
  `
  return { org, note }
}

export async function deleteNote(env = {}, noteId, slug, orgHint = null) {
  const sql = sqlClient(env)
  const org = orgHint?.id ? orgHint : await resolveOrg(sql, slug)
  const id = String(noteId || "").trim()
  if (!id) throw new Error("note id required")

  const deleted = await sql`
    delete from org_notepad_notes
    where organization_id = ${org.id} and id = ${id} and kind = 'sticky'
    returning id
  `
  if (!deleted[0]) throw new Error("Note not found")
  return { org, deleted: true, id }
}
