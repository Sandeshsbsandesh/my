import { useEffect, useRef, useState } from "react"
import { AnimatePresence, motion, useInView, useReducedMotion } from "framer-motion"
import {
  CalendarDays,
  Camera,
  Check,
  Globe,
  Mail,
  MessageCircle,
  Pause,
  Play,
  Radio,
  Search,
  ShieldCheck,
} from "lucide-react"
import { EASE } from "./motion"
import { cn } from "../lib/cn"
import { publicUrl } from "../lib/publicUrl"

const SCENE_MS = 3800
const TICK_MS = 80

type SceneId = "connect" | "capture" | "draft" | "approve" | "send" | "audit"

const SCENES: Array<{ id: SceneId; label: string; caption: string; hub: string }> = [
  {
    id: "connect",
    label: "Connect",
    caption: "Connect Meta, WhatsApp, Google, and your site with real credentials. Each token is verified, then encrypted.",
    hub: "Waiting for channels",
  },
  {
    id: "capture",
    label: "Capture",
    caption: "A Meta Lead Ad and a website form land in seconds — source and UTM tagged on every lead.",
    hub: "+3 new leads",
  },
  {
    id: "draft",
    label: "Draft",
    caption: "The agent writes each next message from lead history and your knowledge base. No invented promises.",
    hub: "Drafting 4 follow-ups…",
  },
  {
    id: "approve",
    label: "Approve",
    caption: "Nothing leaves without you. Approve, edit, or skip each draft.",
    hub: "4 drafts need you",
  },
  {
    id: "send",
    label: "Send",
    caption: "Email through SES, WhatsApp to opted-in contacts, posts queued, greetings on the calendar.",
    hub: "Sending…",
  },
  {
    id: "audit",
    label: "Audit",
    caption: "Every connect, sync, and send is written to the tenant audit log.",
    hub: "All logged",
  },
]

const TOTAL_MS = SCENES.length * SCENE_MS

const SOURCES = [
  { icon: Globe, label: "Website form", y: 16 },
  { icon: Radio, label: "Meta Lead Ads", y: 38 },
  { icon: MessageCircle, label: "WhatsApp", y: 60 },
  { icon: Search, label: "Google / GA4", y: 82 },
]

const OUTPUTS = [
  { icon: Mail, label: "Email · SES", y: 16, result: "Sent" },
  { icon: MessageCircle, label: "WhatsApp", y: 38, result: "Sent" },
  { icon: Camera, label: "Instagram", y: 60, result: "Queued" },
  { icon: CalendarDays, label: "Calendar", y: 82, result: "Added" },
]

const AUDIT = [
  "meta.connect · verified",
  "lead.created · meta_lead_ads",
  "draft.approved · Meera Nair",
  "email.sent · hello@zebriyo.com",
]

const HUB_LEFT = 41
const HUB_RIGHT = 59
const NODE_IN = 27
const NODE_OUT = 73

function curve(x1: number, y1: number, x2: number, y2: number) {
  const mid = (x1 + x2) / 2
  return `M ${x1} ${y1} C ${mid} ${y1}, ${mid} ${y2}, ${x2} ${y2}`
}

function FlowLine({ d, active, reduce }: { d: string; active: boolean; reduce: boolean }) {
  return (
    <>
      <path d={d} fill="none" stroke="rgba(243,240,232,0.12)" strokeWidth={1.25} vectorEffect="non-scaling-stroke" />
      {active ? (
        <motion.path
          d={d}
          fill="none"
          stroke="#e23d12"
          strokeWidth={2}
          strokeLinecap="round"
          strokeDasharray="4 10"
          vectorEffect="non-scaling-stroke"
          initial={{ strokeDashoffset: 0, opacity: 0 }}
          animate={reduce ? { opacity: 1 } : { strokeDashoffset: -28, opacity: 1 }}
          transition={reduce ? { duration: 0 } : { strokeDashoffset: { duration: 0.7, repeat: Infinity, ease: "linear" }, opacity: { duration: 0.3 } }}
        />
      ) : null}
    </>
  )
}

function Node({
  icon: Icon,
  label,
  y,
  side,
  active,
  badge,
}: {
  icon: typeof Globe
  label: string
  y: number
  side: "left" | "right"
  active: boolean
  badge?: string
}) {
  return (
    <div
      className={cn(
        "absolute w-[24%] -translate-y-1/2 rounded-xl border px-2 py-1.5 transition-colors duration-300 sm:px-2.5 sm:py-2",
        side === "left" ? "left-[3%]" : "right-[3%]",
        active ? "border-accent/60 bg-accent/[0.12]" : "border-paper/10 bg-paper/[0.04]",
      )}
      style={{ top: `${y}%` }}
    >
      <div className="flex items-center gap-1.5">
        <Icon className={cn("size-3.5 shrink-0", active ? "text-accent" : "text-paper/55")} aria-hidden="true" />
        <span className="truncate text-[10px] text-paper/85 sm:text-[11.5px]">{label}</span>
      </div>
      <AnimatePresence>
        {badge ? (
          <motion.span
            key={badge}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="mt-1 inline-flex items-center gap-1 text-[9.5px] font-medium text-[#7fd8aa] sm:text-[10px]"
          >
            <Check className="size-2.5" aria-hidden="true" />
            {badge}
          </motion.span>
        ) : null}
      </AnimatePresence>
    </div>
  )
}

function fmt(ms: number) {
  const seconds = Math.floor(ms / 1000)
  return `0:${String(seconds).padStart(2, "0")}`
}

export function IntegrationFlowVideo() {
  const reduce = useReducedMotion() ?? false
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { amount: 0.4 })
  const [playing, setPlaying] = useState(!reduce)
  const [elapsed, setElapsed] = useState(0)

  const running = playing && inView

  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => setElapsed((value) => (value + TICK_MS) % TOTAL_MS), TICK_MS)
    return () => window.clearInterval(timer)
  }, [running])

  const sceneIndex = Math.min(SCENES.length - 1, Math.floor(elapsed / SCENE_MS))
  const scene = SCENES[sceneIndex]
  const local = elapsed - sceneIndex * SCENE_MS
  const approved = scene.id === "approve" && local > 1700

  function seek(index: number) {
    setElapsed(index * SCENE_MS)
  }

  function sourceBadge(index: number) {
    if (scene.id === "connect") return local > 400 + index * 550 ? "Verified" : undefined
    return undefined
  }

  function sourceActive(index: number) {
    if (scene.id === "connect") return local > 400 + index * 550
    if (scene.id === "capture") return index < 2
    return false
  }

  function outputBadge(index: number) {
    if (scene.id === "send") return local > 500 + index * 450 ? OUTPUTS[index].result : undefined
    if (scene.id === "audit") return OUTPUTS[index].result
    return undefined
  }

  const hubBusy = scene.id === "draft" || scene.id === "send"

  return (
    <div ref={ref} className="overflow-hidden rounded-[1.4rem] border border-paper/10 bg-[#13151c] text-paper shadow-[0_40px_90px_-45px_rgba(0,0,0,0.85)]">
      <div className="flex items-center justify-between gap-3 border-b border-paper/10 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="flex gap-1" aria-hidden="true">
            <span className="size-2 rounded-full bg-paper/15" />
            <span className="size-2 rounded-full bg-paper/15" />
            <span className="size-2 rounded-full bg-paper/15" />
          </span>
          <p className="ml-1.5 text-[12px] font-medium text-paper/75">Integration flow</p>
        </div>
        <span className="flex items-center gap-1.5 text-[10.5px] text-paper/50">
          <span className={cn("size-1.5 rounded-full", running ? "bg-accent" : "bg-paper/30")} aria-hidden="true" />
          {running ? "Playing" : "Paused"}
        </span>
      </div>

      <div className="relative h-[22rem] overflow-hidden sm:h-[26rem]">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_50%,rgba(226,61,18,0.14),transparent_55%)]"
        />

        <svg className="absolute inset-0 size-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {SOURCES.map((item, index) => (
            <FlowLine
              key={item.label}
              d={curve(NODE_IN, item.y, HUB_LEFT, 50)}
              active={scene.id === "capture" ? index < 2 : scene.id === "connect" && sourceActive(index)}
              reduce={reduce}
            />
          ))}
          {OUTPUTS.map((item, index) => (
            <FlowLine
              key={item.label}
              d={curve(HUB_RIGHT, 50, NODE_OUT, item.y)}
              active={scene.id === "send" && local > 300 + index * 450}
              reduce={reduce}
            />
          ))}
        </svg>

        {SOURCES.map((item, index) => (
          <Node
            key={item.label}
            icon={item.icon}
            label={item.label}
            y={item.y}
            side="left"
            active={sourceActive(index)}
            badge={sourceBadge(index)}
          />
        ))}

        {OUTPUTS.map((item, index) => (
          <Node
            key={item.label}
            icon={item.icon}
            label={item.label}
            y={item.y}
            side="right"
            active={scene.id === "send" && local > 500 + index * 450}
            badge={outputBadge(index)}
          />
        ))}

        <div className="absolute left-1/2 top-1/2 w-[18%] -translate-x-1/2 -translate-y-1/2 text-center">
          <motion.div
            animate={hubBusy && !reduce ? { scale: [1, 1.06, 1] } : { scale: 1 }}
            transition={{ duration: 1.2, repeat: hubBusy && !reduce ? Infinity : 0 }}
            className="mx-auto size-12 overflow-hidden rounded-2xl ring-1 ring-paper/25 shadow-[0_0_40px_rgba(61,101,245,0.45)] sm:size-14"
          >
            <img src={publicUrl("favicon.svg")} alt="" draggable={false} className="block size-full" />
          </motion.div>
          <p className="mt-2 text-[10.5px] font-semibold sm:text-xs">Zebriyo Agent</p>
          <AnimatePresence mode="wait">
            <motion.p
              key={scene.id}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.25 }}
              className="mt-0.5 text-[9.5px] leading-tight text-paper/55 sm:text-[10.5px]"
            >
              {scene.hub}
            </motion.p>
          </AnimatePresence>
        </div>

        <AnimatePresence>
          {scene.id === "approve" ? (
            <motion.div
              key="approve"
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.35, ease: EASE }}
              className="absolute bottom-3 left-1/2 z-10 w-[min(92%,19rem)] -translate-x-1/2 rounded-2xl border border-paper/12 bg-[#1d2029] p-3 shadow-[0_24px_50px_-24px_rgba(0,0,0,0.9)]"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-paper/45">Draft to approve</p>
                <span className="text-[10px] text-paper/45">1 of 4</span>
              </div>
              <p className="mt-1.5 text-[12px] font-medium">Meera Nair · Asha Kiran Trust</p>
              <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-paper/60">
                Hello Meera, following up on the school-fees proposal — would a short call this week help?
              </p>
              <div className="mt-2.5 flex items-center gap-1.5">
                <motion.span
                  animate={approved ? { scale: [1, 0.9, 1] } : { scale: 1 }}
                  transition={{ duration: 0.3 }}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-semibold transition-colors",
                    approved ? "bg-[#2f9e6a] text-white" : "bg-paper text-ink",
                  )}
                >
                  {approved ? <Check className="size-3" aria-hidden="true" /> : null}
                  {approved ? "Approved" : "Approve"}
                </motion.span>
                <span className="inline-flex rounded-full border border-paper/25 px-2.5 py-1 text-[10.5px] text-paper/80">
                  Edit
                </span>
              </div>
            </motion.div>
          ) : null}

          {scene.id === "audit" ? (
            <motion.div
              key="audit"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.35, ease: EASE }}
              className="absolute bottom-3 left-1/2 z-10 w-[min(92%,19rem)] -translate-x-1/2 rounded-2xl border border-paper/12 bg-[#1d2029] p-3 font-mono shadow-[0_24px_50px_-24px_rgba(0,0,0,0.9)]"
            >
              <p className="flex items-center gap-1.5 font-sans text-[10px] font-medium uppercase tracking-[0.14em] text-paper/45">
                <ShieldCheck className="size-3" aria-hidden="true" />
                Audit log
              </p>
              <ul className="mt-1.5 space-y-1">
                {AUDIT.map((line, index) =>
                  local > 250 + index * 500 || reduce ? (
                    <motion.li
                      key={line}
                      initial={{ opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="truncate text-[10.5px] text-paper/70"
                    >
                      <span className="text-[#7fd8aa]">✓</span> {line}
                    </motion.li>
                  ) : null,
                )}
              </ul>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      <div className="border-t border-paper/10 px-4 py-3">
        <AnimatePresence mode="wait">
          <motion.p
            key={scene.id}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="min-h-[2.5rem] text-[13px] leading-snug text-paper/80"
          >
            <span className="mr-2 rounded bg-accent/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-accent">
              {String(sceneIndex + 1).padStart(2, "0")} {scene.label}
            </span>
            {scene.caption}
          </motion.p>
        </AnimatePresence>

        <div className="mt-3 flex items-center gap-3">
          <button
            type="button"
            onClick={() => setPlaying((value) => !value)}
            className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full bg-paper text-ink transition-transform hover:scale-105"
            aria-label={playing ? "Pause" : "Play"}
          >
            {playing ? <Pause className="size-4" aria-hidden="true" /> : <Play className="size-4 translate-x-px" aria-hidden="true" />}
          </button>

          <div className="flex min-w-0 flex-1 gap-1" role="tablist" aria-label="Chapters">
            {SCENES.map((item, index) => {
              const fill = index < sceneIndex ? 100 : index === sceneIndex ? (local / SCENE_MS) * 100 : 0
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={index === sceneIndex}
                  onClick={() => seek(index)}
                  className="group min-w-0 flex-1 cursor-pointer py-1 text-left"
                >
                  <span className="block h-1 overflow-hidden rounded-full bg-paper/15">
                    <span className="block h-full rounded-full bg-accent" style={{ width: `${fill}%` }} />
                  </span>
                  <span
                    className={cn(
                      "mt-1 hidden truncate text-[10px] sm:block",
                      index === sceneIndex ? "text-paper" : "text-paper/40 group-hover:text-paper/70",
                    )}
                  >
                    {item.label}
                  </span>
                </button>
              )
            })}
          </div>

          <span className="shrink-0 text-[11px] tabular-nums text-paper/50">
            {fmt(elapsed)} / {fmt(TOTAL_MS)}
          </span>
        </div>
      </div>
    </div>
  )
}
