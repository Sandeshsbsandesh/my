import { memo } from "react"
import { Handle, Position, type NodeProps } from "@xyflow/react"
import {
  Bot,
  CheckSquare,
  GitBranch,
  Globe,
  Mail,
  MessageCircle,
  Sparkles,
  Timer,
  Workflow,
  Zap,
} from "lucide-react"
import { cn } from "../../../lib/cn"
import type { SequenceNodeData, SequenceNodeType } from "../../../lib/sequence-graph"

const ICONS: Record<SequenceNodeType, typeof Mail> = {
  trigger: Zap,
  email: Mail,
  whatsapp: MessageCircle,
  wait: Timer,
  condition: GitBranch,
  ai_step: Bot,
  approval: CheckSquare,
  crm_action: Workflow,
  http_request: Globe,
  exit: Sparkles,
}

/** Left colour stripe by node type (mockup). */
const STRIPE: Record<SequenceNodeType, string> = {
  trigger: "bg-emerald-500",
  email: "bg-sky-500",
  whatsapp: "bg-emerald-600",
  wait: "bg-amber-500",
  condition: "bg-[#7c6cf0]",
  ai_step: "bg-[#9bc22a]",
  approval: "bg-[#f0a04b]",
  crm_action: "bg-sky-600",
  http_request: "bg-cyan-500",
  exit: "bg-rose-500",
}

function SequenceFlowNode({ data, selected }: NodeProps) {
  const node = data as SequenceNodeData
  const Icon = ICONS[node.type] || Mail
  const isCondition = node.type === "condition"
  const isTrigger = node.type === "trigger"
  const isExit = node.type === "exit"

  return (
    <div
      className={cn(
        "relative w-[150px] overflow-hidden rounded-xl border border-[color:var(--app-border)] bg-[var(--app-card)] shadow-sm transition-shadow",
        selected && "ring-2 ring-[#f04420]/45 ring-offset-2 ring-offset-[var(--app-input)]",
      )}
    >
      <span className={cn("absolute inset-y-0 left-0 w-[3px]", STRIPE[node.type])} aria-hidden="true" />
      {!isTrigger ? (
        <Handle type="target" position={Position.Left} className="!-left-1.5 !size-2.5 !border-0 !bg-[#c4c0b8]" />
      ) : null}

      <div className="px-3 py-2.5 pl-3.5">
        <div className="flex items-center gap-1.5 text-[color:var(--app-faint)]">
          <Icon className="size-3.5 shrink-0" />
          <p className="truncate text-[11px] font-medium capitalize">{node.type.replace("_", " ")}</p>
        </div>
        <p className="mt-1.5 text-[14px] font-semibold leading-snug tracking-tight text-[var(--app-ink)]">
          {node.label}
        </p>
        <p className="mt-0.5 truncate text-[11px] text-[color:var(--app-faint)]">{summarize(node)}</p>
      </div>

      {!isExit && !isCondition ? (
        <Handle type="source" position={Position.Right} className="!-right-1.5 !size-2.5 !border-0 !bg-[#c4c0b8]" />
      ) : null}
      {isCondition ? (
        <>
          <Handle
            id="yes"
            type="source"
            position={Position.Right}
            style={{ top: "35%" }}
            className="!-right-1.5 !size-2.5 !border-0 !bg-emerald-400"
          />
          <Handle
            id="no"
            type="source"
            position={Position.Right}
            style={{ top: "70%" }}
            className="!-right-1.5 !size-2.5 !border-0 !bg-rose-400"
          />
        </>
      ) : null}
    </div>
  )
}

function summarize(node: SequenceNodeData) {
  const c = node.config || {}
  if (node.type === "trigger") {
    const event = String(c.event || "lead.created")
    return event === "lead.created" ? "Day 0" : event
  }
  if (node.type === "wait") return `+${c.days ?? 0}d`
  if (node.type === "email") {
    const day = c.delayDays != null ? `Day ${c.delayDays}` : "Day 0"
    const key = c.promptKey ? ` · ${c.promptKey}` : ""
    return `${day}${key}`
  }
  if (node.type === "condition") return `If ${c.if || "…"}`
  if (node.type === "http_request") return `${c.method || "POST"}`
  if (node.type === "exit") return String(c.outcome || "handoff")
  if (node.type === "ai_step") return String(c.action || "draft")
  if (node.type === "crm_action") return String(c.action || "update")
  if (node.type === "whatsapp") return String(c.template || "WhatsApp")
  if (node.type === "approval") return String(c.mode || "human")
  return ""
}

export const sequenceNodeTypes = {
  trigger: memo(SequenceFlowNode),
  email: memo(SequenceFlowNode),
  whatsapp: memo(SequenceFlowNode),
  wait: memo(SequenceFlowNode),
  condition: memo(SequenceFlowNode),
  ai_step: memo(SequenceFlowNode),
  approval: memo(SequenceFlowNode),
  crm_action: memo(SequenceFlowNode),
  http_request: memo(SequenceFlowNode),
  exit: memo(SequenceFlowNode),
}
