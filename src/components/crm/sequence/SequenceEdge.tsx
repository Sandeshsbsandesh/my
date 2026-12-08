import { BaseEdge, EdgeLabelRenderer, getBezierPath, type EdgeProps } from "@xyflow/react"
import { Plus } from "lucide-react"

type Extra = {
  onInsert?: (edgeId: string) => void
  delayLabel?: string
}

export function SequenceEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  label,
  markerEnd,
  style,
  data,
}: EdgeProps) {
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
  })
  const extra = data as Extra | undefined
  const onInsert = extra?.onInsert
  const delay = extra?.delayLabel || (label && /^\+?\d+d$/i.test(String(label)) ? String(label) : null)
  const branch = label && !delay ? String(label) : null

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        style={{ stroke: "rgba(140,140,140,0.55)", strokeWidth: 1.5, ...style }}
      />
      <EdgeLabelRenderer>
        <div
          className="nodrag nopan pointer-events-auto absolute flex flex-col items-center gap-1"
          style={{ transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)` }}
        >
          {delay ? (
            <span className="rounded-full border border-[color:var(--app-border)] bg-[var(--app-card)] px-2 py-0.5 text-[10px] font-semibold text-[color:var(--app-muted)] shadow-sm">
              {delay.startsWith("+") ? delay : `+${delay}`}
            </span>
          ) : null}
          {branch ? (
            <span className="rounded-full bg-[var(--app-soft-2)] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.08em] text-[color:var(--app-faint)]">
              {branch}
            </span>
          ) : null}
          <button
            type="button"
            title="Insert node"
            onClick={(e) => {
              e.stopPropagation()
              onInsert?.(id)
            }}
            className="grid size-6 place-items-center rounded-full border border-[color:var(--app-border)] bg-[var(--app-card)] text-[var(--app-ink)] shadow-sm hover:border-[#f04420]/50 hover:text-[#f04420]"
          >
            <Plus className="size-3.5" />
          </button>
        </div>
      </EdgeLabelRenderer>
    </>
  )
}

export const sequenceEdgeTypes = {
  sequence: SequenceEdge,
}
