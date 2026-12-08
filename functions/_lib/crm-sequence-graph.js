import { sqlClient } from "./crm-db.js"
import { ensureTenant } from "./crm-service.js"
import { SEQUENCE_TEMPLATES, findTemplate } from "./crm-templates.js"

const DEFAULT_RULES = {
  stopOnReply: true,
  sendWindow: "09:00-18:00",
  timezone: "Asia/Kolkata",
  skipWeekends: true,
  maxTouches: 5,
  recycleAfterDays: 30,
  approvalMode: "first_n",
  entryCriteria: "",
  exitCriteria: "Stop if lead replies or unsubscribes",
}

function uid(prefix = "n") {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`
}

function defaultEmailConfig(promptKey = "intro") {
  return {
    subject: "Helping simplify {{org}}'s operations",
    body: "Hello {{lead.name}},\n\nI wanted to introduce how we can support {{org}}.\n\nWould you be open to a short conversation?",
    approval: true,
    promptKey,
  }
}

export function blankGraph() {
  const triggerId = uid("tr")
  const emailId = uid("em")
  const exitId = uid("ex")
  return {
    nodes: [
      {
        id: triggerId,
        type: "trigger",
        position: { x: 80, y: 140 },
        data: { type: "trigger", label: "Trigger", config: { event: "lead.created" } },
      },
      {
        id: emailId,
        type: "email",
        position: { x: 360, y: 140 },
        data: { type: "email", label: "Email", config: defaultEmailConfig() },
      },
      {
        id: exitId,
        type: "exit",
        position: { x: 640, y: 140 },
        data: { type: "exit", label: "Exit", config: { outcome: "handoff" } },
      },
    ],
    edges: [
      { id: uid("e"), source: triggerId, target: emailId },
      { id: uid("e"), source: emailId, target: exitId },
    ],
    rules: { ...DEFAULT_RULES },
  }
}

export function graphFromLegacySteps(steps = [], name = "Sequence") {
  const triggerId = uid("tr")
  const nodes = [
    {
      id: triggerId,
      type: "trigger",
      position: { x: 40, y: 120 },
      data: { type: "trigger", label: "Lead created", config: { event: "lead.created" } },
    },
  ]
  const edges = []
  let prev = triggerId
  let x = 280
  for (let index = 0; index < steps.length; index += 1) {
    const step = steps[index]
    if (index > 0 || Number(step.delay_days) > 0) {
      const waitId = uid("wa")
      nodes.push({
        id: waitId,
        type: "wait",
        position: { x, y: 120 },
        data: {
          type: "wait",
          label: `Wait ${step.delay_days} day(s)`,
          config: { days: step.delay_days, businessHoursOnly: true },
        },
      })
      edges.push({ id: uid("e"), source: prev, target: waitId })
      prev = waitId
      x += 240
    }
    const emailId = uid("em")
    nodes.push({
      id: emailId,
      type: "email",
      position: { x, y: 120 },
      data: {
        type: "email",
        label: step.label || step.prompt_key || `Email ${index + 1}`,
        config: { ...defaultEmailConfig(step.prompt_key), promptKey: step.prompt_key },
      },
    })
    edges.push({ id: uid("e"), source: prev, target: emailId })
    prev = emailId
    x += 240
  }
  const exitId = uid("ex")
  nodes.push({
    id: exitId,
    type: "exit",
    position: { x, y: 120 },
    data: { type: "exit", label: "Handoff", config: { outcome: "handoff" } },
  })
  edges.push({ id: uid("e"), source: prev, target: exitId })
  return {
    nodes,
    edges,
    rules: { ...DEFAULT_RULES, entryCriteria: name ? `Sequence: ${name}` : "" },
  }
}

export function normalizeGraph(raw, fallbackSteps = [], name = "Sequence") {
  const obj = raw && typeof raw === "object" ? raw : {}
  if (Array.isArray(obj.nodes) && obj.nodes.length) {
    return {
      nodes: obj.nodes,
      edges: Array.isArray(obj.edges) ? obj.edges : [],
      rules: { ...DEFAULT_RULES, ...(obj.rules || {}) },
    }
  }
  if (fallbackSteps.length) return graphFromLegacySteps(fallbackSteps, name)
  return blankGraph()
}

export function graphFromAiPrompt(prompt = "") {
  const text = String(prompt || "").toLowerCase()
  const wantsWa = /whatsapp|wa\b/.test(text)
  const triggerId = uid("tr")
  const emailId = uid("em")
  const waitId = uid("wa")
  const condId = uid("co")
  const exitYes = uid("ex")
  const nextId = uid(wantsWa ? "wa" : "em")
  const exitNo = uid("ex")
  return {
    nodes: [
      {
        id: triggerId,
        type: "trigger",
        position: { x: 40, y: 160 },
        data: { type: "trigger", label: "Lead created", config: { event: "lead.created" } },
      },
      {
        id: emailId,
        type: "email",
        position: { x: 280, y: 160 },
        data: {
          type: "email",
          label: "Intro email",
          config: defaultEmailConfig("intro"),
        },
      },
      {
        id: waitId,
        type: "wait",
        position: { x: 520, y: 160 },
        data: { type: "wait", label: "Wait 3 days", config: { days: 3, businessHoursOnly: true } },
      },
      {
        id: condId,
        type: "condition",
        position: { x: 760, y: 160 },
        data: { type: "condition", label: "Replied?", config: { if: "lead.replied" } },
      },
      {
        id: exitYes,
        type: "exit",
        position: { x: 1020, y: 40 },
        data: { type: "exit", label: "Handoff", config: { outcome: "handoff" } },
      },
      {
        id: nextId,
        type: wantsWa ? "whatsapp" : "email",
        position: { x: 1020, y: 260 },
        data: wantsWa
          ? {
              type: "whatsapp",
              label: "WhatsApp nudge",
              config: { template: "followup_wa", body: "Hi {{lead.name}} — still useful for {{org}}?" },
            }
          : {
              type: "email",
              label: "Value bump",
              config: defaultEmailConfig("followup_1"),
            },
      },
      {
        id: exitNo,
        type: "exit",
        position: { x: 1260, y: 260 },
        data: { type: "exit", label: "Recycle", config: { outcome: "recycle" } },
      },
    ],
    edges: [
      { id: uid("e"), source: triggerId, target: emailId },
      { id: uid("e"), source: emailId, target: waitId },
      { id: uid("e"), source: waitId, target: condId },
      { id: uid("e"), source: condId, target: exitYes, sourceHandle: "yes", label: "yes" },
      { id: uid("e"), source: condId, target: nextId, sourceHandle: "no", label: "no" },
      { id: uid("e"), source: nextId, target: exitNo },
    ],
    rules: {
      ...DEFAULT_RULES,
      entryCriteria: prompt ? `AI brief: ${String(prompt).slice(0, 120)}` : "",
    },
  }
}

function renderTemplate(text, vars) {
  return String(text || "").replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, key) => {
    const map = {
      "lead.name": vars.name || "",
      "lead.email": vars.email || "",
      org: vars.org || "",
      last_reply: vars.last_reply || "",
      stage: vars.stage || "",
      source: vars.source || "",
    }
    return map[key] ?? `{{${key}}}`
  })
}

/** Dry-run a lead through the graph without sending. */
export function testRunGraph(graph, lead = {}) {
  const nodes = graph?.nodes || []
  const edges = graph?.edges || []
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]))
  const start = nodes.find((n) => n.type === "trigger") || nodes[0]
  const logs = []
  if (!start) return { ok: false, error: "No trigger node", logs }

  const vars = {
    name: lead.name || lead.contact_name || "Alex",
    email: lead.email || lead.contact_email || "alex@example.com",
    org: lead.org || lead.organisation_name || "Acme Org",
    last_reply: lead.last_reply || "",
    stage: lead.stage || "new_lead",
    source: lead.source || "manual",
  }

  let current = start
  let guard = 0
  const visited = new Set()
  while (current && guard < 40) {
    guard += 1
    if (visited.has(current.id)) {
      logs.push({ nodeId: current.id, type: current.type, status: "loop_stop", detail: "Cycle detected" })
      break
    }
    visited.add(current.id)

    const rules = { ...DEFAULT_RULES, ...(graph.rules || {}) }
    if (rules.stopOnReply && vars.last_reply && current.type !== "trigger") {
      logs.push({ nodeId: current.id, type: current.type, status: "stopped", detail: "Global/sequence rule: stop on reply" })
      break
    }

    if (current.type === "email" || current.type === "whatsapp") {
      logs.push({
        nodeId: current.id,
        type: current.type,
        status: "preview",
        detail: "Would send (test mode — not sent)",
        subject: renderTemplate(current.data?.config?.subject || "", vars),
        body: renderTemplate(current.data?.config?.body || "", vars),
      })
    } else if (current.type === "wait") {
      logs.push({
        nodeId: current.id,
        type: current.type,
        status: "wait",
        detail: `Would wait ${current.data?.config?.days ?? 0} day(s)`,
      })
    } else if (current.type === "condition") {
      const cond = current.data?.config?.if || "lead.replied"
      const truthy = cond === "lead.replied" ? Boolean(vars.last_reply) : false
      logs.push({
        nodeId: current.id,
        type: current.type,
        status: "branch",
        detail: `${cond} → ${truthy ? "yes" : "no"}`,
      })
      const handle = truthy ? "yes" : "no"
      const edge =
        edges.find((e) => e.source === current.id && (e.sourceHandle === handle || e.label === handle)) ||
        edges.find((e) => e.source === current.id)
      current = edge ? byId[edge.target] : null
      continue
    } else if (current.type === "http_request") {
      logs.push({
        nodeId: current.id,
        type: current.type,
        status: "http",
        detail: `Would ${current.data?.config?.method || "POST"} ${current.data?.config?.url || "(no url)"}`,
      })
    } else if (current.type === "exit") {
      logs.push({
        nodeId: current.id,
        type: current.type,
        status: "exit",
        detail: `Outcome: ${current.data?.config?.outcome || "handoff"}`,
      })
      break
    } else {
      logs.push({
        nodeId: current.id,
        type: current.type,
        status: "ok",
        detail: current.data?.label || current.type,
      })
    }

    const edge = edges.find((e) => e.source === current.id && !e.sourceHandle)
      || edges.find((e) => e.source === current.id)
    current = edge ? byId[edge.target] : null
  }

  return { ok: true, logs, lead: vars }
}

async function ensureGraphColumns(sql) {
  await sql`alter table followup_sequences add column if not exists graph_json jsonb not null default '{}'::jsonb`
  await sql`alter table followup_sequences add column if not exists rules_json jsonb not null default '{}'::jsonb`
}

export async function getSequenceGraph(env = {}, sequenceId, slug = "goodkarma") {
  const sql = sqlClient(env)
  await ensureGraphColumns(sql)
  const { org } = await ensureTenant(sql, slug)
  const rows = await sql`
    select id, name, description, template_key, is_default, is_active, graph_json, rules_json
    from followup_sequences
    where organization_id = ${org.id} and id = ${sequenceId}
    limit 1
  `
  if (!rows[0]) throw new Error("Sequence not found")
  const steps = await sql`
    select step_order, delay_days, prompt_key, action_type, label
    from sequence_steps
    where sequence_id = ${rows[0].id}
    order by step_order asc
  `
  const stored = {
    ...(rows[0].graph_json && typeof rows[0].graph_json === "object" ? rows[0].graph_json : {}),
    rules: {
      ...DEFAULT_RULES,
      ...(rows[0].rules_json && typeof rows[0].rules_json === "object" ? rows[0].rules_json : {}),
      ...((rows[0].graph_json && rows[0].graph_json.rules) || {}),
    },
  }
  const graph = normalizeGraph(stored, steps, rows[0].name)
  return { org, sequence: rows[0], steps, graph }
}

export async function saveSequenceGraph(env = {}, sequenceId, payload = {}, slug = "goodkarma") {
  const sql = sqlClient(env)
  await ensureGraphColumns(sql)
  const { org } = await ensureTenant(sql, slug)
  const existing = await sql`
    select id from followup_sequences where organization_id = ${org.id} and id = ${sequenceId} limit 1
  `
  if (!existing[0]) throw new Error("Sequence not found")

  const graph = normalizeGraph(payload.graph || payload)
  const name = String(payload.name || "").trim()
  const rules = graph.rules || DEFAULT_RULES

  await sql`
    update followup_sequences
    set
      name = coalesce(nullif(${name}, ''), name),
      graph_json = ${JSON.stringify({ nodes: graph.nodes, edges: graph.edges })}::jsonb,
      rules_json = ${JSON.stringify(rules)}::jsonb,
      updated_at = now()
    where id = ${sequenceId}
  `

  // Keep linear steps in sync for legacy runner / jobs
  const emailNodes = graph.nodes.filter((n) => n.type === "email" || n.type === "whatsapp")
  if (emailNodes.length) {
    await sql`delete from sequence_steps where sequence_id = ${sequenceId}`
    let order = 1
    let delay = 0
    for (const node of graph.nodes) {
      if (node.type === "wait") delay = Number(node.data?.config?.days || 0)
      if (node.type === "email" || node.type === "whatsapp") {
        await sql`
          insert into sequence_steps (
            organization_id, sequence_id, step_order, delay_days, action_type, prompt_key, label
          ) values (
            ${org.id},
            ${sequenceId},
            ${order},
            ${delay},
            ${node.type === "whatsapp" ? "whatsapp" : "email"},
            ${String(node.data?.config?.promptKey || node.type)},
            ${String(node.data?.label || node.type)}
          )
        `
        order += 1
        delay = 0
      }
    }
  }

  return getSequenceGraph(env, sequenceId, slug)
}

export async function createSequence(env = {}, payload = {}, slug = "goodkarma") {
  const sql = sqlClient(env)
  await ensureGraphColumns(sql)
  const { org } = await ensureTenant(sql, slug)
  const mode = payload.mode || "blank"
  const name = String(payload.name || "New sequence").trim() || "New sequence"

  let graph = payload.graph ? normalizeGraph(payload.graph) : blankGraph()
  if (!payload.graph && mode === "template" && payload.templateKey) {
    const template = findTemplate(payload.templateKey) || SEQUENCE_TEMPLATES[0]
    graph = graphFromLegacySteps(
      (template?.steps || []).map((s) => ({
        delay_days: s.delayDays,
        prompt_key: s.promptKey,
        label: s.label,
        action_type: "email",
      })),
      template?.name || name,
    )
  } else if (!payload.graph && mode === "ai") {
    graph = graphFromAiPrompt(payload.prompt || name)
  }

  const [row] = await sql`
    insert into followup_sequences (
      organization_id, name, description, is_active, is_default, graph_json, rules_json
    ) values (
      ${org.id},
      ${name},
      ${mode === "ai" ? `AI: ${String(payload.prompt || "").slice(0, 180)}` : null},
      true,
      false,
      ${JSON.stringify({ nodes: graph.nodes, edges: graph.edges })}::jsonb,
      ${JSON.stringify(graph.rules || DEFAULT_RULES)}::jsonb
    )
    returning id, name
  `

  return saveSequenceGraph(env, row.id, { name, graph }, slug)
}

export async function duplicateSequence(env = {}, sequenceId, slug = "goodkarma") {
  const current = await getSequenceGraph(env, sequenceId, slug)
  return createSequence(
    env,
    {
      mode: "blank",
      name: `${current.sequence.name} copy`,
      graph: current.graph,
    },
    slug,
  )
}

export async function deleteSequence(env = {}, sequenceId, slug = "goodkarma") {
  const sql = sqlClient(env)
  const { org } = await ensureTenant(sql, slug)
  const rows = await sql`
    select id, is_default from followup_sequences
    where organization_id = ${org.id} and id = ${sequenceId}
    limit 1
  `
  if (!rows[0]) throw new Error("Sequence not found")
  if (rows[0].is_default) throw new Error("Cannot delete the default sequence")
  await sql`update followup_sequences set is_active = false, updated_at = now() where id = ${sequenceId}`
  return { ok: true, id: sequenceId }
}

/** Scaffold for scheduled execution — walks enrollments later; for now returns plan. */
export async function planSequenceRun(env = {}, sequenceId, slug = "goodkarma") {
  const detail = await getSequenceGraph(env, sequenceId, slug)
  return {
    sequenceId,
    org: detail.org,
    nodeCount: detail.graph.nodes.length,
    edgeCount: detail.graph.edges.length,
    rules: detail.graph.rules,
    note: "Runner scaffold ready — enrolls leads and executes nodes on cron.",
  }
}
