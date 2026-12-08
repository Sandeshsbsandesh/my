export type SequenceNodeType =
  | "trigger"
  | "email"
  | "whatsapp"
  | "wait"
  | "condition"
  | "ai_step"
  | "approval"
  | "crm_action"
  | "http_request"
  | "exit"

export type SequenceNodeData = {
  label: string
  type: SequenceNodeType
  config: Record<string, unknown>
}

export type SequenceGraphNode = {
  id: string
  type: SequenceNodeType
  position: { x: number; y: number }
  data: SequenceNodeData
}

export type SequenceGraphEdge = {
  id: string
  source: string
  target: string
  label?: string
  sourceHandle?: string | null
  targetHandle?: string | null
}

export type SequenceRules = {
  stopOnReply: boolean
  sendWindow: string
  timezone: string
  skipWeekends: boolean
  maxTouches: number
  recycleAfterDays: number
  approvalMode: "always" | "first_n" | "auto"
  entryCriteria: string
  exitCriteria: string
}

export type SequenceGraph = {
  nodes: SequenceGraphNode[]
  edges: SequenceGraphEdge[]
  rules: SequenceRules
}

export const DEFAULT_RULES: SequenceRules = {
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

export const NODE_CATALOG: Array<{
  type: SequenceNodeType
  label: string
  description: string
  tone: string
}> = [
  { type: "trigger", label: "Trigger", description: "Lead created, import, webhook…", tone: "emerald" },
  { type: "email", label: "Email", description: "Send a drafted email", tone: "orange" },
  { type: "whatsapp", label: "WhatsApp", description: "Template or free-text WA", tone: "green" },
  { type: "wait", label: "Wait", description: "Delay days / business hours", tone: "amber" },
  { type: "condition", label: "Condition", description: "Branch on reply / open / score", tone: "violet" },
  { type: "ai_step", label: "AI step", description: "Draft, classify, summarize", tone: "lilac" },
  { type: "approval", label: "Approval", description: "Human reviews before send", tone: "peach" },
  { type: "crm_action", label: "CRM action", description: "Update field / stage / tag", tone: "slate" },
  { type: "http_request", label: "HTTP / webhook", description: "Call n8n, Zapier, any API", tone: "cyan" },
  { type: "exit", label: "Exit", description: "Handoff, recycle, mark lost", tone: "rose" },
]

export function uid(prefix = "n") {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`
}

export function defaultConfig(type: SequenceNodeType): Record<string, unknown> {
  switch (type) {
    case "trigger":
      return { event: "lead.created" }
    case "email":
      return {
        subject: "Helping simplify {{org}}'s operations",
        body: "Hello {{lead.name}},\n\nI wanted to introduce how we can support {{org}}.\n\nWould you be open to a short conversation?",
        approval: true,
        promptKey: "intro",
      }
    case "whatsapp":
      return { template: "intro_wa", body: "Hi {{lead.name}} — quick note for {{org}}." }
    case "wait":
      return { days: 3, until: "", businessHoursOnly: true }
    case "condition":
      return { if: "lead.replied", yesLabel: "yes", noLabel: "no" }
    case "ai_step":
      return { action: "draft_message", prompt: "Write a short follow-up for {{org}}" }
    case "approval":
      return { mode: "human", note: "Review draft before send" }
    case "crm_action":
      return { action: "add_tag", value: "nurture" }
    case "http_request":
      return { method: "POST", url: "", headers: {}, body: "{}" }
    case "exit":
      return { outcome: "handoff", note: "Notify owner" }
    default:
      return {}
  }
}

export function defaultLabel(type: SequenceNodeType) {
  return NODE_CATALOG.find((n) => n.type === type)?.label || type
}

export function createNode(
  type: SequenceNodeType,
  position: { x: number; y: number },
  overrides?: Partial<SequenceNodeData>,
): SequenceGraphNode {
  return {
    id: uid(type === "trigger" ? "tr" : type.slice(0, 2)),
    type,
    position,
    data: {
      type,
      label: overrides?.label || defaultLabel(type),
      config: { ...defaultConfig(type), ...(overrides?.config || {}) },
    },
  }
}

/** Build a linear agent graph from legacy sequence_steps rows. */
export function graphFromLegacySteps(
  steps: Array<{ delay_days: number; prompt_key: string; label?: string | null; action_type?: string }>,
  name = "Sequence",
): SequenceGraph {
  const trigger = createNode("trigger", { x: 40, y: 120 }, { label: "Lead created" })
  const nodes: SequenceGraphNode[] = [trigger]
  const edges: SequenceGraphEdge[] = []
  let prev = trigger.id
  let x = 280

  steps.forEach((step, index) => {
    if (index > 0 || step.delay_days > 0) {
      const wait = createNode("wait", { x, y: 120 }, {
        label: `Wait ${step.delay_days} day${step.delay_days === 1 ? "" : "s"}`,
        config: { days: step.delay_days, businessHoursOnly: true },
      })
      nodes.push(wait)
      edges.push({ id: uid("e"), source: prev, target: wait.id })
      prev = wait.id
      x += 240
    }
    const email = createNode("email", { x, y: 120 }, {
      label: step.label || step.prompt_key || `Email ${index + 1}`,
      config: {
        ...defaultConfig("email"),
        promptKey: step.prompt_key,
        delayDays: step.delay_days,
        subject: undefined,
      },
    })
    nodes.push(email)
    edges.push({
      id: uid("e"),
      source: prev,
      target: email.id,
      label: nodes.find((n) => n.id === prev)?.type === "wait" ? `+${step.delay_days}d` : undefined,
    })
    prev = email.id
    x += 240
  })

  const exit = createNode("exit", { x, y: 120 }, { label: "Handoff" })
  nodes.push(exit)
  edges.push({ id: uid("e"), source: prev, target: exit.id })

  return {
    nodes,
    edges,
    rules: { ...DEFAULT_RULES, entryCriteria: name ? `Sequence: ${name}` : "" },
  }
}

export function blankGraph(): SequenceGraph {
  const trigger = createNode("trigger", { x: 80, y: 140 })
  const email = createNode("email", { x: 360, y: 140 })
  const exit = createNode("exit", { x: 640, y: 140 })
  return {
    nodes: [trigger, email, exit],
    edges: [
      { id: uid("e"), source: trigger.id, target: email.id },
      { id: uid("e"), source: email.id, target: exit.id },
    ],
    rules: { ...DEFAULT_RULES },
  }
}

export function normalizeGraph(raw: unknown, fallbackSteps?: Parameters<typeof graphFromLegacySteps>[0]): SequenceGraph {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Partial<SequenceGraph> & {
    rules?: Partial<SequenceRules>
  }
  if (Array.isArray(obj.nodes) && obj.nodes.length) {
    return {
      nodes: obj.nodes as SequenceGraphNode[],
      edges: Array.isArray(obj.edges) ? (obj.edges as SequenceGraphEdge[]) : [],
      rules: { ...DEFAULT_RULES, ...(obj.rules || {}) },
    }
  }
  if (fallbackSteps?.length) return graphFromLegacySteps(fallbackSteps)
  return blankGraph()
}

export const SEQUENCE_VARIABLES = [
  "{{lead.name}}",
  "{{lead.email}}",
  "{{org}}",
  "{{last_reply}}",
  "{{stage}}",
  "{{source}}",
]

export function renderTemplate(text: string, vars: Record<string, string>) {
  return String(text || "").replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, key: string) => {
    const map: Record<string, string> = {
      "lead.name": vars.name || vars["lead.name"] || "",
      "lead.email": vars.email || vars["lead.email"] || "",
      org: vars.org || "",
      last_reply: vars.last_reply || "",
      stage: vars.stage || "",
      source: vars.source || "",
    }
    return map[key] ?? `{{${key}}}`
  })
}
