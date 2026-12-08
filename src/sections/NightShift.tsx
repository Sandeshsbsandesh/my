import { useEffect, useRef, useState } from "react"
import { AnimatePresence, motion, useInView, useReducedMotion } from "framer-motion"
import { CheckCheck, Globe, MessageCircle, Moon, PenLine, Radio, UserPlus, type LucideIcon } from "lucide-react"
import { EASE } from "../components/motion"
import { cn } from "../lib/cn"
import { publicUrl } from "../lib/publicUrl"

const VB = { w: 1100, h: 280 }
const CORE = { x: 550, y: 140, r: 62 }
const IN_X = 250
const OUT_X = 850
const ROWS = [52, 140, 228]

type Node = { icon: LucideIcon; title: string; sub: string; color: string }

const INPUTS: Node[] = [
  { icon: Globe, title: "Website enquiry", sub: "yourbusiness.in", color: "#6f8cff" },
  { icon: Radio, title: "Meta Lead Ads", sub: "Instagram", color: "#ff6fa0" },
  { icon: MessageCircle, title: "WhatsApp", sub: "+91 98•••", color: "#2ee6a6" },
]

const OUTPUTS: Node[] = [
  { icon: CheckCheck, title: "Reply sent to Meera", sub: "Call at 10 AM", color: "#2ee6a6" },
  { icon: PenLine, title: "Follow-up drafted", sub: "Needs your yes", color: "#b3a9ff" },
  { icon: UserPlus, title: "New lead added", sub: "Rohan · pricing", color: "#ffb020" },
]

const FEED = [
  "Replied to Meera on WhatsApp",
  "Scored Rohan K. as warm · 82",
  "Drafted follow-up for Asha Kiran Trust",
  "Logged Meta lead · Priya S.",
  "Scheduled reminder for 10:00 AM",
  "Drafted Diwali greeting · 12 contacts",
]

const inPath = (y: number) =>
  `M ${IN_X} ${y} C ${IN_X + 100} ${y}, ${CORE.x - CORE.r - 70} ${CORE.y}, ${CORE.x - CORE.r - 6} ${CORE.y}`
const outPath = (y: number) =>
  `M ${CORE.x + CORE.r + 6} ${CORE.y} C ${CORE.x + CORE.r + 70} ${CORE.y}, ${OUT_X - 100} ${y}, ${OUT_X} ${y}`

const pct = (v: number, total: number) => `${(v / total) * 100}%`

function useClock(running: boolean) {
  const [secs, setSecs] = useState(2 * 3600 + 14 * 60 + 7)
  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => setSecs((s) => s + 1), 1000)
    return () => window.clearInterval(id)
  }, [running])
  const h = Math.floor(secs / 3600) % 12 || 12
  const m = String(Math.floor(secs / 60) % 60).padStart(2, "0")
  const s = String(secs % 60).padStart(2, "0")
  return { hm: `${h}:${m}`, s }
}

function Core({ running }: { running: boolean }) {
  return (
    <div className="relative size-full">
      <motion.div
        aria-hidden
        className="absolute -inset-[30%] rounded-full bg-[radial-gradient(circle,rgba(111,140,255,0.28),transparent_62%)]"
        animate={running ? { scale: [1, 1.08, 1], opacity: [0.7, 1, 0.7] } : undefined}
        transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        aria-hidden
        className="absolute -inset-[10%] rounded-full"
        style={{
          background:
            "conic-gradient(from 0deg, transparent 0deg, rgba(111,140,255,0.9) 60deg, transparent 120deg, rgba(226,61,18,0.8) 220deg, transparent 280deg)",
          WebkitMask: "radial-gradient(farthest-side, transparent calc(100% - 2px), #000 calc(100% - 2px))",
          mask: "radial-gradient(farthest-side, transparent calc(100% - 2px), #000 calc(100% - 2px))",
        }}
        animate={running ? { rotate: -360 } : undefined}
        transition={{ duration: 7, repeat: Infinity, ease: "linear" }}
      />
      <div className="absolute inset-0 grid place-items-center rounded-full border border-white/15 bg-[radial-gradient(circle_at_35%_28%,rgba(134,162,255,0.55),rgba(61,101,245,0.35)_40%,rgba(10,12,28,0.95)_75%)] shadow-[0_0_60px_-10px_rgba(61,101,245,0.7)]">
        <img
          src={publicUrl("favicon.svg")}
          alt=""
          draggable={false}
          className="w-[42%] rounded-[24%] shadow-[0_8px_20px_rgba(0,0,0,0.5)] ring-1 ring-white/25"
        />
      </div>
    </div>
  )
}

function NodeCard({ node, active }: { node: Node; active: boolean }) {
  const Icon = node.icon
  return (
    <div
      className={cn(
        "relative flex h-full items-center gap-2.5 rounded-xl border bg-white/[0.035] px-3 backdrop-blur-md transition-[border-color,background-color,box-shadow] duration-500",
        active ? "bg-white/[0.07]" : "border-white/10",
      )}
      style={active ? { borderColor: `${node.color}99`, boxShadow: `0 0 28px -10px ${node.color}` } : undefined}
    >
      <span
        className="grid size-7 shrink-0 place-items-center rounded-lg"
        style={{ background: `${node.color}1f`, color: node.color }}
      >
        <Icon className="size-3.5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[12px] font-medium text-paper">{node.title}</span>
        <span className="block truncate text-[10px] text-paper/45">{node.sub}</span>
      </span>
      <span className="relative flex size-1.5 shrink-0">
        {active ? (
          <span className="absolute inset-0 animate-ping rounded-full" style={{ background: node.color }} />
        ) : null}
        <span
          className="relative size-1.5 rounded-full"
          style={{ background: active ? node.color : "rgba(255,255,255,0.2)" }}
        />
      </span>
    </div>
  )
}

/** Overnight sales agent flow — one viewport tall. */
export function NightShift() {
  const reduce = useReducedMotion() ?? false
  const ref = useRef<HTMLElement>(null)
  const inView = useInView(ref, { amount: 0.25 })
  const running = inView && !reduce
  const clock = useClock(running)
  const [step, setStep] = useState(0)

  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => setStep((n) => n + 1), 1900)
    return () => window.clearInterval(id)
  }, [running])

  const active = step % 3
  const feedItem = FEED[step % FEED.length]
  const handled = Math.min(48, 23 + step)
  const drafts = Math.min(18, 7 + Math.floor(step / 3))

  return (
    <section
      ref={ref}
      id="night-shift"
      className="relative flex flex-col justify-center overflow-hidden bg-[#07080d] text-paper lg:min-h-[calc(100svh-4rem)]"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_55%,rgba(61,101,245,0.16),transparent_50%),radial-gradient(ellipse_at_85%_0%,rgba(226,61,18,0.1),transparent_40%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.3] [background-image:linear-gradient(rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.04)_1px,transparent_1px)] [background-size:40px_40px] [mask-image:radial-gradient(ellipse_at_center,#000_28%,transparent_72%)]"
      />

      <div className="wrap relative py-10 sm:py-12 lg:py-10">
        {/* Compact header row */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between lg:gap-8">
          <div className="max-w-xl">
            <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-paper/55">
              <span className="size-1.5 rounded-full bg-accent" aria-hidden />
              AI Sales Agent · Night shift
            </p>
            <h2 className="mt-2 font-serif text-[clamp(1.85rem,6.5vw,2.6rem)] leading-[1.05] tracking-[-0.03em]">
              While you sleep, it keeps selling.
            </h2>
            <p className="mt-2 max-w-[44ch] text-sm leading-snug text-paper/55">
              Replies and drafts before morning — nothing sends without your approval.
            </p>
          </div>

          <div className="flex w-full flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-white/10 bg-white/[0.035] px-3.5 py-2.5 backdrop-blur-md sm:w-auto sm:gap-x-5 sm:px-4 lg:w-auto">
            <div className="flex items-baseline gap-1.5">
              <Moon className="size-3.5 text-paper/50" />
              <span className="font-serif text-2xl leading-none tabular-nums tracking-[-0.02em]">
                {clock.hm}
                <span className="text-sm text-paper/40">:{clock.s}</span>
              </span>
              <span className="text-xs text-paper/45">AM</span>
            </div>
            <span className="hidden h-6 w-px bg-white/10 sm:block" />
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#2ee6a6]">
              <span className="relative flex size-1.5">
                <span className="absolute inset-0 animate-ping rounded-full bg-[#2ee6a6]" />
                <span className="relative size-1.5 rounded-full bg-[#2ee6a6]" />
              </span>
              On shift
            </div>
            <span className="hidden h-6 w-px bg-white/10 sm:block" />
            <p className="text-[11px] text-paper/55">
              <span className="font-semibold tabular-nums text-paper">{handled}</span> leads ·{" "}
              <span className="font-semibold tabular-nums text-paper">{drafts}</span> drafts
            </p>
          </div>
        </div>

        {/* Desktop flow */}
        <div
          className="relative mx-auto mt-5 hidden max-h-[min(280px,42svh)] w-full lg:block"
          style={{ aspectRatio: `${VB.w} / ${VB.h}` }}
        >
          <svg className="absolute inset-0 size-full" viewBox={`0 0 ${VB.w} ${VB.h}`} aria-hidden>
            <defs>
              <filter id="ns-glow" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="3" result="b" />
                <feMerge>
                  <feMergeNode in="b" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            {ROWS.map((y, i) => (
              <g key={`in-${y}`}>
                <path d={inPath(y)} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth={1.25} />
                <path
                  d={inPath(y)}
                  fill="none"
                  stroke={INPUTS[i].color}
                  strokeWidth={1.25}
                  strokeOpacity={active === i ? 0.75 : 0.2}
                  style={{ transition: "stroke-opacity 0.5s" }}
                />
                {running ? (
                  <circle r={3.5} fill={INPUTS[i].color} filter="url(#ns-glow)">
                    <animateMotion dur="2.2s" begin={`${i * 0.7}s`} repeatCount="indefinite" path={inPath(y)} />
                  </circle>
                ) : null}
              </g>
            ))}
            {ROWS.map((y, i) => (
              <g key={`out-${y}`}>
                <path d={outPath(y)} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth={1.25} />
                <path
                  d={outPath(y)}
                  fill="none"
                  stroke={OUTPUTS[i].color}
                  strokeWidth={1.25}
                  strokeOpacity={active === i ? 0.75 : 0.2}
                  style={{ transition: "stroke-opacity 0.5s" }}
                />
                {running ? (
                  <circle r={3.5} fill={OUTPUTS[i].color} filter="url(#ns-glow)">
                    <animateMotion dur="2.2s" begin={`${1 + i * 0.7}s`} repeatCount="indefinite" path={outPath(y)} />
                  </circle>
                ) : null}
              </g>
            ))}
          </svg>

          {INPUTS.map((node, i) => (
            <div
              key={node.title}
              className="absolute"
              style={{ left: 0, width: pct(IN_X, VB.w), top: pct(ROWS[i] - 24, VB.h), height: pct(48, VB.h) }}
            >
              <NodeCard node={node} active={active === i} />
            </div>
          ))}

          {OUTPUTS.map((node, i) => (
            <div
              key={node.title}
              className="absolute"
              style={{ left: pct(OUT_X, VB.w), right: 0, top: pct(ROWS[i] - 24, VB.h), height: pct(48, VB.h) }}
            >
              <NodeCard node={node} active={active === i} />
            </div>
          ))}

          <div
            className="absolute"
            style={{
              left: pct(CORE.x - CORE.r, VB.w),
              top: pct(CORE.y - CORE.r, VB.h),
              width: pct(CORE.r * 2, VB.w),
              height: pct(CORE.r * 2, VB.h),
            }}
          >
            <Core running={running} />
          </div>
        </div>

        {/* Mobile vertical flow — desktop diagram unchanged above */}
        <div className="mt-6 space-y-3 lg:hidden">
          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-paper/40">Coming in</p>
            <ul className="space-y-2">
              {INPUTS.map((node, i) => (
                <li key={node.title} className="h-12">
                  <NodeCard node={node} active={active === i} />
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col items-center gap-2 py-1">
            <span aria-hidden className="h-5 w-px bg-gradient-to-b from-white/25 to-white/5" />
            <div className="size-[4.5rem] shrink-0 sm:size-20">
              <Core running={running} />
            </div>
            <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-paper/45">Agent desk</p>
            <span aria-hidden className="h-5 w-px bg-gradient-to-b from-white/5 to-white/25" />
          </div>

          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-paper/40">Going out</p>
            <ul className="space-y-2">
              {OUTPUTS.map((node, i) => (
                <li key={node.title} className="h-12">
                  <NodeCard node={node} active={active === i} />
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Single activity strip */}
        <div className="mt-5 flex items-center gap-2.5 overflow-hidden rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 font-mono text-[11px] sm:gap-3 sm:px-3.5 sm:text-[12px]">
          <span className="shrink-0 text-paper/35">Live</span>
          <span className="hidden h-3 w-px shrink-0 bg-white/10 sm:block" />
          <div className="relative min-h-[1.1em] min-w-0 flex-1 overflow-hidden">
            <AnimatePresence mode="wait" initial={false}>
              <motion.p
                key={step}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.3, ease: EASE }}
                className="truncate text-paper/80"
              >
                <span className="text-[#2ee6a6]">✓</span> {feedItem}
              </motion.p>
            </AnimatePresence>
          </div>
          <span className="hidden shrink-0 text-paper/40 sm:inline">You sleep · wake 7:00</span>
        </div>
      </div>
    </section>
  )
}
