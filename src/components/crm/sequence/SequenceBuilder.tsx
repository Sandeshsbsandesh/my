import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  addEdge,
  useEdgesState,
  useNodesState,
  type Connection,
  type Edge,
  type Node,
  type OnSelectionChangeParams,
} from "@xyflow/react"
import "@xyflow/react/dist/style.css"
import { Check, ChevronDown, FlaskConical, ListTree, Plus, Save, SlidersHorizontal, Star } from "lucide-react"
import { cn } from "../../../lib/cn"
import {
  NODE_CATALOG,
  createNode,
  uid,
  type SequenceGraph,
  type SequenceNodeData,
  type SequenceNodeType,
  type SequenceRules,
} from "../../../lib/sequence-graph"
import { sequenceEdgeTypes } from "./SequenceEdge"
import { SequenceInspector, type SequenceStreamOption } from "./SequenceInspector"
import { sequenceNodeTypes } from "./SequenceFlowNodes"

export type PlaybookOption = {
  id: string
  name: string
  is_default?: boolean
  step_count?: number | null
}

type Props = {
  graph: SequenceGraph
  onChange: (graph: SequenceGraph) => void
  onSave: () => void
  onTestRun: () => void
  saving?: boolean
  testing?: boolean
  playbooks?: PlaybookOption[]
  selectedPlaybookId?: string | null
  onSelectPlaybook?: (id: string) => void
  onNewPlaybook?: () => void
  draftName?: string
  onDraftNameChange?: (name: string) => void
  onDuplicatePlaybook?: () => void
  onDeletePlaybook?: () => void
  onSetDefaultPlaybook?: () => void
  streams?: SequenceStreamOption[]
}

function delayFromWait(node: Node | undefined): string | undefined {
  if (!node || node.type !== "wait") return undefined
  const days = Number((node.data as SequenceNodeData)?.config?.days ?? 0)
  return `+${days}d`
}

function toFlowNodes(graph: SequenceGraph): Node[] {
  return graph.nodes.map((n) => ({
    id: n.id,
    type: n.type,
    position: n.position,
    data: n.data,
  }))
}

function toFlowEdges(graph: SequenceGraph, flowNodes: Node[], onInsert: (edgeId: string) => void): Edge[] {
  const byId = new Map(flowNodes.map((n) => [n.id, n]))
  return graph.edges.map((e) => {
    const source = byId.get(e.source)
    const fromLabel = e.label && /^\+?\d+d$/i.test(String(e.label)) ? String(e.label) : undefined
    const delayLabel = fromLabel || delayFromWait(source)
    const branchLabel = e.label && !delayLabel ? e.label : undefined
    return {
      id: e.id,
      source: e.source,
      target: e.target,
      label: branchLabel,
      sourceHandle: e.sourceHandle || undefined,
      targetHandle: e.targetHandle || undefined,
      type: "sequence",
      data: { onInsert, delayLabel },
    }
  })
}

function BuilderInner({
  graph,
  onChange,
  onSave,
  onTestRun,
  saving,
  testing,
  playbooks = [],
  selectedPlaybookId,
  onSelectPlaybook,
  onNewPlaybook,
  draftName,
  onDraftNameChange,
  onDuplicatePlaybook,
  onDeletePlaybook,
  onSetDefaultPlaybook,
  streams = [],
}: Props) {
  const [nodes, setNodes, onNodesChange] = useNodesState(toFlowNodes(graph))
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [panel, setPanel] = useState<"node" | "rules" | null>(null)
  const [pickerEdgeId, setPickerEdgeId] = useState<string | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  const [playbookOpen, setPlaybookOpen] = useState(false)
  const addRef = useRef<HTMLDivElement>(null)
  const playbookRef = useRef<HTMLDivElement>(null)

  const insertOnEdge = useCallback((edgeId: string) => {
    setPickerEdgeId(edgeId)
    setAddOpen(false)
  }, [])

  const emitGraph = useCallback(
    (nextNodes: Node[], nextEdges: Edge[], rules: SequenceRules) => {
      onChange({
        nodes: nextNodes.map((n) => ({
          id: n.id,
          type: (n.type || "email") as SequenceNodeType,
          position: n.position,
          data: n.data as SequenceNodeData,
        })),
        edges: nextEdges.map((e) => {
          const delay = (e.data as { delayLabel?: string } | undefined)?.delayLabel
          return {
            id: e.id,
            source: e.source,
            target: e.target,
            label: delay || (e.label ? String(e.label) : undefined),
            sourceHandle: e.sourceHandle,
            targetHandle: e.targetHandle,
          }
        }),
        rules,
      })
    },
    [onChange],
  )

  useEffect(() => {
    setEdges((current) =>
      current.map((e) => {
        const source = nodes.find((n) => n.id === e.source)
        const delayLabel =
          (e.data as { delayLabel?: string } | undefined)?.delayLabel || delayFromWait(source)
        return {
          ...e,
          type: "sequence",
          data: { ...(e.data || {}), onInsert: insertOnEdge, delayLabel },
        }
      }),
    )
  }, [insertOnEdge, nodes, setEdges])

  useEffect(() => {
    const flowNodes = toFlowNodes(graph)
    const firstId = flowNodes[0]?.id ?? null
    setNodes(flowNodes.map((n, i) => ({ ...n, selected: i === 0 })))
    setEdges(toFlowEdges(graph, flowNodes, insertOnEdge))
    if (firstId) {
      setSelectedId(firstId)
      setPanel("node")
    }
    // remount key handles sequence identity
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (addRef.current && !addRef.current.contains(e.target as HTMLElement)) setAddOpen(false)
      if (playbookRef.current && !playbookRef.current.contains(e.target as HTMLElement)) setPlaybookOpen(false)
    }
    document.addEventListener("mousedown", onDoc)
    return () => document.removeEventListener("mousedown", onDoc)
  }, [])

  const selected = useMemo(() => {
    const n = nodes.find((x) => x.id === selectedId)
    if (!n) return null
    return { id: n.id, data: n.data as SequenceNodeData }
  }, [nodes, selectedId])

  const selectedPlaybook = playbooks.find((p) => p.id === selectedPlaybookId)
  const showInspector = panel === "rules" || (panel === "node" && !!selected)
  const showMinimap = nodes.length > 6

  const onConnect = useCallback(
    (connection: Connection) => {
      setEdges((eds) => {
        const next = addEdge(
          { ...connection, id: uid("e"), type: "sequence", data: { onInsert: insertOnEdge } },
          eds,
        )
        emitGraph(nodes, next, graph.rules)
        return next
      })
    },
    [emitGraph, graph.rules, insertOnEdge, nodes, setEdges],
  )

  const onSelectionChange = useCallback((params: OnSelectionChangeParams) => {
    const id = params.nodes[0]?.id || null
    setSelectedId(id)
    if (id) setPanel("node")
    else setPanel((p) => (p === "node" ? null : p))
  }, [])

  function persist(nextNodes: Node[], nextEdges: Edge[], rules = graph.rules) {
    setNodes(nextNodes)
    setEdges(nextEdges)
    emitGraph(nextNodes, nextEdges, rules)
  }

  function addNode(type: SequenceNodeType, at?: { x: number; y: number }) {
    const node = createNode(type, at || { x: 180 + nodes.length * 40, y: 80 + (nodes.length % 3) * 40 })
    const flowNode: Node = { id: node.id, type: node.type, position: node.position, data: node.data }
    const nextNodes = [...nodes, flowNode]
    persist(nextNodes, edges)
    setSelectedId(node.id)
    setPanel("node")
    setPickerEdgeId(null)
    setAddOpen(false)
  }

  function insertNodeOnEdge(type: SequenceNodeType) {
    if (!pickerEdgeId) return
    const edge = edges.find((e) => e.id === pickerEdgeId)
    if (!edge) return
    const source = nodes.find((n) => n.id === edge.source)
    const target = nodes.find((n) => n.id === edge.target)
    const mid = {
      x: ((source?.position.x || 0) + (target?.position.x || 0)) / 2,
      y: ((source?.position.y || 0) + (target?.position.y || 0)) / 2,
    }
    const node = createNode(type, mid)
    const flowNode: Node = { id: node.id, type: node.type, position: node.position, data: node.data }
    const nextNodes = [...nodes, flowNode]
    const nextEdges = edges
      .filter((e) => e.id !== pickerEdgeId)
      .concat([
        {
          id: uid("e"),
          source: edge.source,
          target: node.id,
          sourceHandle: edge.sourceHandle,
          type: "sequence",
          data: { onInsert: insertOnEdge, delayLabel: delayFromWait(source) },
        },
        {
          id: uid("e"),
          source: node.id,
          target: edge.target,
          targetHandle: edge.targetHandle,
          type: "sequence",
          data: { onInsert: insertOnEdge, delayLabel: delayFromWait(flowNode) },
        },
      ])
    persist(nextNodes, nextEdges)
    setSelectedId(node.id)
    setPanel("node")
    setPickerEdgeId(null)
  }

  function patchNode(id: string, patch: Partial<SequenceNodeData>) {
    const nextNodes = nodes.map((n) =>
      n.id === id ? { ...n, data: { ...(n.data as SequenceNodeData), ...patch } } : n,
    )
    persist(nextNodes, edges)
  }

  function patchConfig(id: string, key: string, value: unknown) {
    const nextNodes = nodes.map((n) => {
      if (n.id !== id) return n
      const data = n.data as SequenceNodeData
      return { ...n, data: { ...data, config: { ...data.config, [key]: value } } }
    })
    // refresh delay labels when wait days change
    const nextEdges =
      key === "days"
        ? edges.map((e) => {
            if (e.source !== id) return e
            return {
              ...e,
              data: {
                ...(e.data || {}),
                onInsert: insertOnEdge,
                delayLabel: `+${Number(value) || 0}d`,
              },
            }
          })
        : edges
    persist(nextNodes, nextEdges)
  }

  function duplicateNode(id: string) {
    const src = nodes.find((n) => n.id === id)
    if (!src) return
    const data = src.data as SequenceNodeData
    const node = createNode(data.type, { x: src.position.x + 40, y: src.position.y + 40 }, {
      label: `${data.label} copy`,
      config: { ...data.config },
    })
    const flowNode: Node = { id: node.id, type: node.type, position: node.position, data: node.data }
    persist([...nodes, flowNode], edges)
    setSelectedId(node.id)
    setPanel("node")
  }

  function deleteNode(id: string) {
    const nextNodes = nodes.filter((n) => n.id !== id)
    const nextEdges = edges.filter((e) => e.source !== id && e.target !== id)
    persist(nextNodes, nextEdges)
    if (selectedId === id) {
      setSelectedId(null)
      setPanel(null)
    }
  }

  function closePanel() {
    setPanel(null)
    setSelectedId(null)
    setNodes((current) => current.map((n) => ({ ...n, selected: false })))
  }

  return (
    <div className="flex h-[min(72vh,46rem)] flex-col overflow-hidden rounded-[1.25rem] border border-[color:var(--app-border)] bg-[var(--app-input)]">
      {/* One toolbar row */}
      <div className="relative z-20 flex shrink-0 flex-wrap items-center gap-2 border-b border-[color:var(--app-border)] bg-[var(--app-card)] px-3 py-2.5">
        <div className="relative min-w-0 flex-1" ref={playbookRef}>
          <button
            type="button"
            onClick={() => setPlaybookOpen((o) => !o)}
            className="inline-flex max-w-full items-center gap-2 rounded-xl border border-[color:var(--app-border)] bg-[var(--app-input)] px-3 py-2 text-left hover:border-[#f04420]/35"
          >
            <ListTree className="size-4 shrink-0 text-[color:var(--app-faint)]" />
            <span className="min-w-0 truncate text-[13px] font-semibold text-[var(--app-ink)]">
              {draftName || selectedPlaybook?.name || "Playbook"}
            </span>
            <ChevronDown className="size-3.5 shrink-0 text-[color:var(--app-faint)]" />
          </button>
          <span className="ml-2 hidden text-[12px] text-[color:var(--app-faint)] sm:inline">Editable workflow</span>

          {playbookOpen ? (
            <div className="absolute left-0 top-[calc(100%+0.35rem)] z-30 w-[min(100vw-2rem,18rem)] rounded-2xl border border-[color:var(--app-border)] bg-[var(--app-card)] p-2 shadow-xl">
              {onDraftNameChange ? (
                <label className="mb-2 block px-1 text-[11px] text-[color:var(--app-muted)]">
                  Sequence name
                  <input
                    value={draftName || ""}
                    onChange={(e) => onDraftNameChange(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[color:var(--app-border)] bg-[var(--app-input)] px-2.5 py-1.5 text-[13px] outline-none focus:border-[#f04420]/50"
                  />
                </label>
              ) : null}
              <ul className="max-h-52 space-y-0.5 overflow-auto">
                {playbooks.map((seq) => (
                  <li key={seq.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectPlaybook?.(seq.id)
                        setPlaybookOpen(false)
                      }}
                      className={cn(
                        "flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-[12px]",
                        selectedPlaybookId === seq.id
                          ? "bg-[#f04420]/10 font-semibold text-[var(--app-ink)]"
                          : "text-[color:var(--app-muted)] hover:bg-[var(--app-hover)] hover:text-[var(--app-ink)]",
                      )}
                    >
                      <span className="truncate">{seq.name}</span>
                      {seq.is_default ? (
                        <span className="shrink-0 rounded-full bg-[#f04420] px-1.5 py-0.5 text-[9px] font-semibold text-white">
                          Default
                        </span>
                      ) : null}
                    </button>
                  </li>
                ))}
              </ul>
              <div className="mt-1.5 border-t border-[color:var(--app-border)] pt-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onNewPlaybook?.()
                    setPlaybookOpen(false)
                  }}
                  className="flex w-full items-center gap-1.5 rounded-xl px-2.5 py-2 text-[12px] font-medium text-[#f04420] hover:bg-[#f04420]/10"
                >
                  <Plus className="size-3.5" />
                  New playbook
                </button>
                {onDuplicatePlaybook ? (
                  <button
                    type="button"
                    onClick={() => {
                      onDuplicatePlaybook()
                      setPlaybookOpen(false)
                    }}
                    className="w-full rounded-xl px-2.5 py-1.5 text-left text-[11px] text-[color:var(--app-muted)] hover:bg-[var(--app-hover)]"
                  >
                    Duplicate
                  </button>
                ) : null}
                {onDeletePlaybook ? (
                  <button
                    type="button"
                    onClick={() => {
                      onDeletePlaybook()
                      setPlaybookOpen(false)
                    }}
                    className="w-full rounded-xl px-2.5 py-1.5 text-left text-[11px] text-rose-400 hover:bg-rose-400/10"
                  >
                    Delete
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          {onSetDefaultPlaybook ? (
            selectedPlaybook?.is_default ? (
              <span className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 text-[12px] font-medium text-emerald-700">
                <Check className="size-3.5" />
                Workspace default
              </span>
            ) : (
              <button
                type="button"
                onClick={() => onSetDefaultPlaybook()}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[color:var(--app-border)] bg-[var(--app-input)] px-3 text-[12px] font-medium text-[var(--app-ink)] hover:border-[#f04420]/40"
                title="New leads use this sequence until they get their own plan"
              >
                <Star className="size-3.5" />
                Make default sequence
              </button>
            )
          ) : null}
          <div className="relative" ref={addRef}>
            <button
              type="button"
              onClick={() => setAddOpen((o) => !o)}
              className="inline-flex h-9 items-center gap-1 rounded-xl border border-[color:var(--app-border)] bg-[var(--app-input)] px-3 text-[12px] font-medium text-[var(--app-ink)] hover:border-[#f04420]/40"
            >
              <Plus className="size-3.5" />
              Add step
              <ChevronDown className="size-3.5 text-[color:var(--app-faint)]" />
            </button>
            {addOpen ? (
              <div className="absolute right-0 top-[calc(100%+0.35rem)] z-30 w-56 rounded-2xl border border-[color:var(--app-border)] bg-[var(--app-card)] p-1.5 shadow-xl">
                {NODE_CATALOG.filter((n) => n.type !== "trigger").map((item) => (
                  <button
                    key={item.type}
                    type="button"
                    title={item.description}
                    onClick={() => addNode(item.type)}
                    className="flex w-full flex-col rounded-xl px-2.5 py-2 text-left hover:bg-[var(--app-hover)]"
                  >
                    <span className="text-[12px] font-semibold">{item.label}</span>
                    <span className="text-[10px] text-[color:var(--app-faint)]">{item.description}</span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <button
            type="button"
            onClick={onTestRun}
            disabled={testing}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[color:var(--app-border)] bg-[var(--app-input)] px-3 text-[12px] font-medium disabled:opacity-50"
          >
            <FlaskConical className="size-3.5" />
            {testing ? "Testing…" : "Test run"}
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={saving}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#f04420] px-3 text-[12px] font-medium text-white disabled:opacity-50"
          >
            <Save className="size-3.5" />
            {saving ? "Saving…" : "Save"}
          </button>
          <button
            type="button"
            title="Rules"
            onClick={() => setPanel((p) => (p === "rules" ? null : "rules"))}
            className={cn(
              "grid size-9 place-items-center rounded-xl border border-[color:var(--app-border)] bg-[var(--app-input)] text-[var(--app-ink)] hover:border-[#f04420]/40",
              panel === "rules" && "border-[#f04420]/45 bg-[#f04420]/10",
            )}
          >
            <SlidersHorizontal className="size-3.5" />
          </button>
        </div>
      </div>

      {/* Canvas + docked right-end inspector (never floats mid-canvas) */}
      <div className="relative flex min-h-0 min-w-0 flex-1">
        <div className="relative min-h-0 min-w-0 flex-1">
          <ReactFlow
            className="sequence-builder-flow"
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onNodeDragStop={(_event, _node, currentNodes) => emitGraph(currentNodes, edges, graph.rules)}
            onConnect={onConnect}
            onNodeClick={(_e, node) => {
              setSelectedId(node.id)
              setPanel("node")
            }}
            onSelectionChange={onSelectionChange}
            nodeTypes={sequenceNodeTypes}
            edgeTypes={sequenceEdgeTypes}
            elementsSelectable
            fitView
            proOptions={{ hideAttribution: true }}
          >
            <Background variant={BackgroundVariant.Dots} gap={20} size={1.2} color="rgba(128,128,128,0.28)" />
            <Controls
              showInteractive={false}
              position="bottom-left"
              className="sequence-builder-controls !m-3 !overflow-hidden !rounded-full !border !border-[color:var(--app-border)] !bg-[var(--app-card)] !shadow-sm"
            />
            {showMinimap ? (
              <MiniMap
                className="!bg-[var(--app-card)] !border-[color:var(--app-border)]"
                nodeColor={() => "#f04420"}
                maskColor="rgba(0,0,0,0.28)"
              />
            ) : null}
          </ReactFlow>

          {pickerEdgeId ? (
            <div className="absolute inset-x-0 bottom-3 z-30 mx-auto w-[min(100%-1.5rem,28rem)] rounded-2xl border border-[color:var(--app-border)] bg-[var(--app-card)] p-3 shadow-xl">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-[12px] font-semibold">Insert node</p>
                <button type="button" className="text-[11px] text-[color:var(--app-muted)]" onClick={() => setPickerEdgeId(null)}>
                  Cancel
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {NODE_CATALOG.filter((n) => n.type !== "trigger" && n.type !== "exit").map((item) => (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() => insertNodeOnEdge(item.type)}
                    className="rounded-xl border border-[color:var(--app-border)] px-2 py-2 text-left text-[11px] hover:border-[#f04420]/40"
                  >
                    <span className="font-semibold">{item.label}</span>
                    <span className="mt-0.5 block text-[10px] text-[color:var(--app-faint)]">{item.description}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        {showInspector ? (
          <div className="relative z-20 h-full w-[min(100%,22rem)] shrink-0 self-stretch border-l border-[color:var(--app-border)] bg-[var(--app-card)]">
            <SequenceInspector
              node={panel === "node" ? selected : null}
              rules={graph.rules}
              mode={panel === "rules" ? "rules" : "node"}
              streams={streams}
              onClose={closePanel}
              onChangeNode={patchNode}
              onChangeConfig={patchConfig}
              onChangeRules={(patch) => emitGraph(nodes, edges, { ...graph.rules, ...patch })}
              onDuplicate={duplicateNode}
              onDelete={deleteNode}
            />
          </div>
        ) : null}
      </div>
    </div>
  )
}

export function SequenceBuilder(props: Props) {
  return (
    <ReactFlowProvider>
      <BuilderInner {...props} />
    </ReactFlowProvider>
  )
}
