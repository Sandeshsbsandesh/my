import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react"
import {
  AnimatePresence,
  MotionConfig,
  animate,
  motion,
  useAnimationFrame,
  useInView,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion"
import {
  ArrowRight,
  ArrowUp,
  CalendarDays,
  Check,
  CheckCheck,
  Globe,
  History,
  Mail,
  MessageCircle,
  MousePointer2,
  Pause,
  Play,
  Radio,
  Search,
  Sparkles,
} from "lucide-react"
import { Button } from "./Button"
import { EASE } from "./motion"
import { cn } from "../lib/cn"
import { publicUrl } from "../lib/publicUrl"

const WIDE = { w: 1280, h: 720 }
const TALL = { w: 720, h: 960 }
const TALL_BELOW = 640

const SCENES = [
  { id: "ask", label: "Ask", dur: 3.4, accent: "#3d65f5" },
  { id: "connect", label: "Connect", dur: 3.5, accent: "#3d65f5" },
  { id: "sort", label: "Sort", dur: 3.3, accent: "#2ee6a6" },
  { id: "moments", label: "Moments", dur: 3.0, accent: "#ffb020" },
  { id: "draft", label: "Draft", dur: 3.6, accent: "#8b7cff" },
  { id: "approve", label: "Approve", dur: 3.4, accent: "#2ee6a6" },
  { id: "results", label: "Results", dur: 3.6, accent: "#e23d12" },
] as const

type SceneId = (typeof SCENES)[number]["id"]

const STARTS = SCENES.reduce<number[]>((acc, _, i) => {
  acc.push(i === 0 ? 0 : acc[i - 1] + SCENES[i - 1].dur)
  return acc
}, [])
const TOTAL = STARTS[STARTS.length - 1] + SCENES[SCENES.length - 1].dur

function sceneAt(t: number) {
  for (let i = STARTS.length - 1; i >= 0; i--) if (t >= STARTS[i]) return i
  return 0
}

function fmt(seconds: number) {
  const s = Math.floor(seconds)
  return `0:${String(s).padStart(2, "0")}`
}

function useAt(seconds: number) {
  const reduce = useReducedMotion()
  const [on, setOn] = useState(Boolean(reduce))
  useEffect(() => {
    if (reduce) return
    const id = window.setTimeout(() => setOn(true), seconds * 1000)
    return () => window.clearTimeout(id)
  }, [seconds, reduce])
  return on
}

function useTyped(length: number, delay: number, speed: number) {
  const reduce = useReducedMotion()
  const [n, setN] = useState(reduce ? length : 0)
  useEffect(() => {
    if (reduce) return
    let i = 0
    let interval = 0
    const start = window.setTimeout(() => {
      interval = window.setInterval(() => {
        i += 1
        setN(i)
        if (i >= length) window.clearInterval(interval)
      }, speed)
    }, delay * 1000)
    return () => {
      window.clearTimeout(start)
      window.clearInterval(interval)
    }
  }, [length, delay, speed, reduce])
  return n
}

function useCount(to: number, delay: number, duration = 1.6) {
  const reduce = useReducedMotion()
  const [value, setValue] = useState(reduce ? to : 0)
  useEffect(() => {
    if (reduce) return
    const controls = animate(0, to, { duration, delay, ease: EASE, onUpdate: (v) => setValue(Math.round(v)) })
    return () => controls.stop()
  }, [to, delay, duration, reduce])
  return value
}

function useStageSize() {
  const ref = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState({ w: 1280, h: 720 })
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => {
      setBox({ w: entry.contentRect.width, h: entry.contentRect.height })
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  const tall = box.w < TALL_BELOW
  const dims = tall ? TALL : WIDE
  // Cover like a full-bleed video (fills width + height, slight crop OK)
  const scale = Math.max(box.w / dims.w, box.h / dims.h)
  return { ref, tall, dims, scale, box }
}

function hexToRgb(hex: string) {
  const n = Number.parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

/* ------------------------------------------------------------------ */
/* Background field                                                    */
/* ------------------------------------------------------------------ */

function AuroraField({
  accent,
  running,
  w,
  h,
  scale,
}: {
  accent: string
  running: boolean
  w: number
  h: number
  scale: number
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const target = useRef(hexToRgb(accent))
  const current = useRef(hexToRgb(accent))
  const clock = useRef(0)
  const points = useRef<Array<{ x: number; y: number; vx: number; vy: number }>>([])

  useEffect(() => {
    target.current = hexToRgb(accent)
  }, [accent])

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return

    const k = Math.min(window.devicePixelRatio || 1, 2) * Math.max(scale, 0.3)
    canvas.width = Math.round(w * k)
    canvas.height = Math.round(h * k)

    if (points.current.length === 0) {
      points.current = Array.from({ length: 64 }, () => ({
        x: Math.random() * w,
        y: Math.random() * h * 0.7,
        vx: (Math.random() - 0.5) * 18,
        vy: (Math.random() - 0.5) * 12,
      }))
    }

    let raf = 0
    let last = performance.now()

    const draw = (dt: number) => {
      const t = (clock.current += dt)
      const c = current.current
      const g = target.current
      for (let i = 0; i < 3; i++) c[i] += (g[i] - c[i]) * Math.min(1, dt * 2.2)
      const acc = `${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])}`

      ctx.setTransform(k, 0, 0, k, 0, 0)
      ctx.globalCompositeOperation = "source-over"
      ctx.globalAlpha = 1
      ctx.fillStyle = "#05060d"
      ctx.fillRect(0, 0, w, h)

      const blobs: Array<[number, number, string, number, number]> = [
        [0.28 + 0.06 * Math.sin(t * 0.3), 0.32 + 0.05 * Math.cos(t * 0.24), acc, 0.42, 0.62],
        [0.82 + 0.05 * Math.cos(t * 0.22), 0.74, "46,230,166", 0.14, 0.5],
        [0.66, 0.08 + 0.04 * Math.sin(t * 0.4), "226,61,18", 0.13, 0.45],
      ]
      for (const [bx, by, col, alpha, r] of blobs) {
        const x = bx * w
        const y = by * h
        const grad = ctx.createRadialGradient(x, y, 0, x, y, r * w)
        grad.addColorStop(0, `rgba(${col},${alpha})`)
        grad.addColorStop(1, `rgba(${col},0)`)
        ctx.fillStyle = grad
        ctx.fillRect(0, 0, w, h)
      }

      const horizon = h * 0.64
      ctx.strokeStyle = `rgba(${acc},1)`
      ctx.lineWidth = 1
      for (let i = 0; i < 16; i++) {
        const p = ((i + t * 0.35) % 16) / 16
        const y = horizon + (h - horizon) * p * p
        ctx.globalAlpha = 0.16 * p
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(w, y)
        ctx.stroke()
      }
      ctx.globalAlpha = 0.08
      for (let i = -12; i <= 12; i++) {
        ctx.beginPath()
        ctx.moveTo(w / 2, horizon)
        ctx.lineTo(w / 2 + i * (w / 9), h)
        ctx.stroke()
      }

      const pts = points.current
      for (const p of pts) {
        p.x += p.vx * dt
        p.y += p.vy * dt
        if (p.x < 0 || p.x > w) p.vx *= -1
        if (p.y < 0 || p.y > h * 0.72) p.vy *= -1
      }
      ctx.strokeStyle = "rgba(169,180,255,1)"
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const d = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y)
          if (d < 130) {
            ctx.globalAlpha = (1 - d / 130) * 0.16
            ctx.beginPath()
            ctx.moveTo(pts[i].x, pts[i].y)
            ctx.lineTo(pts[j].x, pts[j].y)
            ctx.stroke()
          }
        }
        ctx.globalAlpha = 0.45
        ctx.fillStyle = "#cfd6ff"
        ctx.beginPath()
        ctx.arc(pts[i].x, pts[i].y, 1.6, 0, Math.PI * 2)
        ctx.fill()
      }

      ctx.globalCompositeOperation = "lighter"
      for (let i = 0; i < 3; i++) {
        const p = ((t * 0.12 + i / 3) % 1) * 1.6 - 0.3
        const sx = p * w
        const sy = h * (0.12 + i * 0.18)
        const grad = ctx.createLinearGradient(sx - 220, sy - 60, sx, sy)
        grad.addColorStop(0, `rgba(${acc},0)`)
        grad.addColorStop(1, `rgba(${acc},0.55)`)
        ctx.globalAlpha = 0.5
        ctx.strokeStyle = grad
        ctx.lineWidth = 1.6
        ctx.beginPath()
        ctx.moveTo(sx - 220, sy - 60)
        ctx.lineTo(sx, sy)
        ctx.stroke()
      }
      ctx.globalCompositeOperation = "source-over"
    }

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      draw(dt)
      raf = requestAnimationFrame(loop)
    }

    if (running) raf = requestAnimationFrame(loop)
    else draw(0)
    return () => cancelAnimationFrame(raf)
  }, [running, w, h, scale])

  return <canvas ref={ref} aria-hidden className="absolute inset-0" style={{ width: w, height: h }} />
}

/* ------------------------------------------------------------------ */
/* Shared pieces                                                       */
/* ------------------------------------------------------------------ */

function SceneHeading({
  tall,
  kicker,
  accent,
  children,
}: {
  tall: boolean
  kicker: string
  accent: string
  children: ReactNode
}) {
  return (
    <div
      className={cn(
        "absolute",
        tall ? "inset-x-[56px] top-[88px] text-center" : "left-[110px] right-[110px] top-[96px] max-w-[640px]",
      )}
    >
      <motion.p
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15, duration: 0.5, ease: EASE }}
        className="text-[12px] font-semibold uppercase tracking-[0.22em]"
        style={{ color: accent }}
      >
        {kicker}
      </motion.p>
      <motion.h3
        initial={{ opacity: 0, y: 26, filter: "blur(10px)" }}
        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
        transition={{ delay: 0.25, duration: 0.7, ease: EASE }}
        className={cn(
          "mt-[8px] font-serif leading-[1.05] tracking-[-0.03em] text-white",
          tall ? "text-[34px]" : "text-[38px]",
        )}
      >
        {children}
      </motion.h3>
    </div>
  )
}

function Glass({ className, children, style }: { className?: string; children: ReactNode; style?: CSSProperties }) {
  return (
    <div
      className={cn(
        "rounded-[22px] border border-white/12 bg-[linear-gradient(160deg,rgba(255,255,255,0.09),rgba(255,255,255,0.03))] shadow-[0_30px_60px_-30px_rgba(0,0,0,0.8)] backdrop-blur-md",
        className,
      )}
      style={style}
    >
      {children}
    </div>
  )
}

function Hub({ size }: { size: number }) {
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <div className="absolute -inset-[55%] rounded-full bg-[radial-gradient(circle,rgba(61,101,245,0.5),transparent_62%)]" />
      {[0, 1, 2].map((k) => (
        <motion.div
          key={k}
          className={cn(
            "absolute rounded-full border-2 border-dashed",
            k === 1 ? "border-[#2ee6a6]/50" : "border-white/20",
          )}
          style={{ inset: -(16 + k * 20) }}
          animate={{ rotate: k % 2 ? -360 : 360 }}
          transition={{ duration: 16 + k * 6, repeat: Infinity, ease: "linear" }}
        />
      ))}
      <motion.div
        className="absolute inset-0 grid place-items-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#86a2ff,#3d65f5_45%,#141c4a)] shadow-[0_0_70px_rgba(61,101,245,0.65)]"
        animate={{ scale: [1, 1.045, 1] }}
        transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
      >
        <img
          src={publicUrl("favicon.svg")}
          alt=""
          draggable={false}
          className="rounded-[24%] shadow-[0_10px_26px_rgba(0,0,0,0.5)] ring-1 ring-white/30"
          style={{ width: size * 0.44, height: size * 0.44 }}
        />
      </motion.div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Scene 1 — Ask                                                       */
/* ------------------------------------------------------------------ */

const PROMPT = "Follow up with this week’s warm leads"

function AskScene({ tall }: { tall: boolean }) {
  const n = useTyped(PROMPT.length, 0.55, 22)
  const sent = useAt(1.85)
  const thinking = useAt(2.05)
  const checks = [useAt(2.35), useAt(2.55), useAt(2.75)]
  const typing = n < PROMPT.length && !sent
  const words = ["A", "sales", "guy", "who", "never", "sleeps."]

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center px-[56px] text-center">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: EASE }}
        className="inline-flex items-center gap-[10px] rounded-full border border-white/15 bg-white/[0.06] py-[7px] pl-[8px] pr-[16px] text-[14px] font-medium text-white/80"
      >
        <img src={publicUrl("favicon.svg")} alt="" className="size-[26px] rounded-[8px]" />
        Your sales desk · always on
      </motion.div>

      <h2
        className={cn(
          "mt-[20px] font-serif leading-[0.98] tracking-[-0.035em] text-white",
          tall ? "max-w-[560px] text-[48px]" : "text-[58px]",
        )}
      >
        {words.map((word, i) => (
          <motion.span
            key={word}
            className={cn("inline-block", i >= 3 && "italic text-transparent bg-[linear-gradient(90deg,#8fa6ff,#e23d12_60%,#ffb020)] bg-clip-text")}
            initial={{ opacity: 0, y: 34, filter: "blur(12px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ delay: 0.2 + i * 0.09, duration: 0.7, ease: EASE }}
          >
            {word}
            {i < words.length - 1 ? "\u00a0" : ""}
          </motion.span>
        ))}
      </h2>

      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: sent ? [1, 1.03, 1] : 1 }}
        transition={{ delay: sent ? 0 : 0.7, duration: sent ? 0.45 : 0.6, ease: EASE }}
        className="relative mt-[28px]"
        style={{ width: tall ? 540 : 680 }}
      >
        <div className="relative overflow-hidden rounded-full p-[2px]">
          <motion.div
            aria-hidden
            className="absolute -inset-[200%] bg-[conic-gradient(from_0deg,#3d65f5,#2ee6a6,#ffb020,#e23d12,#8b7cff,#3d65f5)]"
            animate={{ rotate: 360 }}
            transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
          />
          <div className="relative flex h-[62px] items-center gap-[12px] rounded-full bg-[#0c0f20]/95 pl-[22px] pr-[9px]">
            <Sparkles className="size-[20px] shrink-0 text-[#8fa6ff]" />
            <p className="min-w-0 flex-1 truncate text-left text-[18px] font-medium text-white">
              {n === 0 ? <span className="text-white/35">Tell your 24/7 sales guy what to do…</span> : PROMPT.slice(0, n)}
              {typing ? (
                <motion.span
                  className="ml-[3px] inline-block h-[26px] w-[2px] translate-y-[4px] bg-[#2ee6a6]"
                  animate={{ opacity: [1, 0, 1] }}
                  transition={{ duration: 0.8, repeat: Infinity }}
                />
              ) : null}
            </p>
            <motion.span
              className="relative grid size-[44px] shrink-0 place-items-center rounded-full bg-[linear-gradient(135deg,#ff7a45,#e23d12)] text-white shadow-[0_0_30px_rgba(226,61,18,0.6)]"
              animate={n >= PROMPT.length && !sent ? { scale: [1, 1.12, 1] } : { scale: sent ? 0.9 : 1 }}
              transition={{ duration: 0.6, repeat: n >= PROMPT.length && !sent ? Infinity : 0 }}
            >
              {sent ? <Check className="size-[20px]" /> : <ArrowUp className="size-[20px]" />}
            </motion.span>
          </div>
        </div>

        {sent ? (
          <motion.span
            aria-hidden
            className="absolute right-[39px] top-1/2 size-[56px] -translate-y-1/2 rounded-full border-2 border-[#e23d12]"
            initial={{ scale: 1, opacity: 0.9 }}
            animate={{ scale: 9, opacity: 0 }}
            transition={{ duration: 1.2, ease: "easeOut" }}
          />
        ) : null}
      </motion.div>

      <div className="mt-[26px] h-[44px]">
        <AnimatePresence mode="wait">
          {!thinking ? (
            <motion.div
              key="chips"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ delay: 0.9 }}
              className="flex flex-wrap justify-center gap-[10px]"
            >
              {["Follow up warm leads", "Sync Meta Lead Ads", "Draft Diwali wishes"].map((chip, i) => (
                <span
                  key={chip}
                  className={cn(
                    "rounded-full border px-[16px] py-[8px] text-[15px]",
                    i === 0 ? "border-[#2ee6a6]/60 bg-[#2ee6a6]/12 text-[#9ff3d2]" : "border-white/12 text-white/50",
                  )}
                >
                  {chip}
                </span>
              ))}
            </motion.div>
          ) : (
            <motion.div
              key="thinking"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-wrap items-center justify-center gap-x-[22px] gap-y-[8px] text-[17px] text-white/75"
            >
              {["128 leads", "5 channels", "festival dates"].map((item, i) => (
                <span key={item} className="inline-flex items-center gap-[8px]">
                  <span
                    className={cn(
                      "grid size-[22px] place-items-center rounded-full transition-colors duration-300",
                      checks[i] ? "bg-[#2ee6a6] text-[#05060d]" : "border border-white/25",
                    )}
                  >
                    {checks[i] ? <Check className="size-[14px]" /> : null}
                  </span>
                  Checking {item}
                </span>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Scene 2 — Connect                                                   */
/* ------------------------------------------------------------------ */

const SOURCES = [
  { label: "Website forms", short: "Website", icon: Globe, color: "#3d65f5", count: 38 },
  { label: "Meta Lead Ads", short: "Meta Ads", icon: Radio, color: "#ff6fa0", count: 46 },
  { label: "WhatsApp", short: "WhatsApp", icon: MessageCircle, color: "#2ee6a6", count: 21 },
  { label: "Email replies", short: "Email", icon: Mail, color: "#ffb020", count: 11 },
  { label: "Google search", short: "Google", icon: Search, color: "#8b7cff", count: 12 },
]

function ConnectScene({ tall }: { tall: boolean }) {
  const dims = tall ? TALL : WIDE
  const total = useCount(128, 1.4, 2.4)
  const hubSize = tall ? 150 : 180
  const hub = tall ? { x: 360, y: 500 } : { x: 620, y: 420 }

  const nodes = SOURCES.map((s, i) =>
    tall
      ? { ...s, left: 36 + i * 130, top: 250, width: 118, height: 96, sx: 36 + i * 130 + 59, sy: 346 }
      : { ...s, left: 96, top: 230 + i * 86, width: 248, height: 64, sx: 344, sy: 230 + i * 86 + 32 },
  )
  const path = (sx: number, sy: number) =>
    tall
      ? `M ${sx} ${sy} C ${sx} ${sy + 70}, ${hub.x} ${hub.y - 150}, ${hub.x} ${hub.y - hubSize / 2 - 6}`
      : `M ${sx} ${sy} C ${sx + 110} ${sy}, ${hub.x - 200} ${hub.y}, ${hub.x - hubSize / 2 - 6} ${hub.y}`

  return (
    <div className="absolute inset-0">
      <SceneHeading tall={tall} kicker="01 · Connect" accent="#8fa6ff">
        He catches leads from <span className="italic text-[#8fa6ff]">everywhere.</span>
      </SceneHeading>

      <svg className="absolute inset-0" width={dims.w} height={dims.h} aria-hidden>
        {nodes.map((node, i) => (
          <motion.path
            key={node.label}
            d={path(node.sx, node.sy)}
            fill="none"
            stroke={node.color}
            strokeOpacity={0.55}
            strokeWidth={2}
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ delay: 0.75 + i * 0.16, duration: 0.8, ease: EASE }}
          />
        ))}
      </svg>

      {nodes.map((node, i) =>
        [0, 1].map((j) => (
          <motion.span
            key={`${node.label}-${j}`}
            aria-hidden
            className="absolute left-0 top-0 size-[12px] rounded-full"
            style={{
              background: node.color,
              boxShadow: `0 0 16px 4px ${node.color}`,
              offsetPath: `path("${path(node.sx, node.sy)}")`,
            }}
            initial={{ offsetDistance: "0%", opacity: 0 }}
            animate={{ offsetDistance: "100%", opacity: [0, 1, 1, 0] }}
            transition={{ delay: 1.4 + i * 0.15 + j * 0.8, duration: 1.5, repeat: Infinity, repeatDelay: 0.1, ease: "easeIn" }}
          />
        )),
      )}

      {nodes.map((node, i) => {
        const Icon = node.icon
        return (
          <motion.div
            key={node.label}
            className="absolute"
            style={{ left: node.left, top: node.top, width: node.width, height: node.height }}
            initial={{ opacity: 0, x: tall ? 0 : -30, y: tall ? -20 : 0, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
            transition={{ delay: 0.5 + i * 0.16, duration: 0.55, ease: EASE }}
          >
            <Glass
              className={cn(
                "flex size-full items-center gap-[12px] px-[14px]",
                tall && "flex-col justify-center gap-[8px] px-[6px] text-center",
              )}
            >
              <span
                className="grid size-[38px] shrink-0 place-items-center rounded-[12px]"
                style={{ background: `${node.color}26`, color: node.color }}
              >
                <Icon className="size-[20px]" />
              </span>
              <span className={cn("min-w-0 flex-1", tall && "flex-none")}>
                <span className="block truncate text-[17px] font-medium text-white">{tall ? node.short : node.label}</span>
                {!tall ? <span className="block text-[13px] text-white/45">Connected · live</span> : null}
              </span>
              {!tall ? (
                <motion.span
                  initial={{ opacity: 0, scale: 0.6 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 1.6 + i * 0.22 }}
                  className="rounded-full px-[10px] py-[4px] text-[14px] font-semibold"
                  style={{ background: `${node.color}22`, color: node.color }}
                >
                  +{node.count}
                </motion.span>
              ) : null}
            </Glass>
          </motion.div>
        )
      })}

      <motion.div
        className="absolute"
        style={{ left: hub.x - hubSize / 2, top: hub.y - hubSize / 2 }}
        initial={{ opacity: 0, scale: 0.4 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.35, duration: 0.8, ease: [0.34, 1.56, 0.64, 1] }}
      >
        <Hub size={hubSize} />
      </motion.div>
      <motion.p
        className="absolute text-center text-[15px] font-medium text-white/70"
        style={{ left: hub.x - 140, top: hub.y + hubSize / 2 + 64, width: 280 }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1 }}
      >
        On duty · 24/7 · never sleeps
      </motion.p>

      <motion.div
        className="absolute"
        style={tall ? { left: 70, top: 690, width: 580 } : { left: 820, top: 230, width: 340 }}
        initial={{ opacity: 0, x: tall ? 0 : 30, y: tall ? 20 : 0 }}
        animate={{ opacity: 1, x: 0, y: 0 }}
        transition={{ delay: 1.1, duration: 0.6, ease: EASE }}
      >
        <Glass className={cn("p-[24px]", tall && "p-[20px]")}>
          <p className="text-[14px] font-medium uppercase tracking-[0.18em] text-white/45">Leads found · 7 days</p>
          <p className={cn("mt-[6px] font-serif leading-none text-white tabular-nums", tall ? "text-[64px]" : "text-[84px]")}>
            {total}
          </p>
          <div className={cn("mt-[18px] space-y-[10px]", tall && "mt-[12px] space-y-[7px]")}>
            {SOURCES.map((s, i) => (
              <div key={s.label} className="flex items-center gap-[10px] text-[14px]">
                <span className="w-[92px] shrink-0 text-white/60">{s.short}</span>
                <span className="h-[8px] flex-1 overflow-hidden rounded-full bg-white/10">
                  <motion.span
                    className="block h-full rounded-full"
                    style={{ background: s.color }}
                    initial={{ width: "0%" }}
                    animate={{ width: `${(s.count / 46) * 100}%` }}
                    transition={{ delay: 1.6 + i * 0.15, duration: 0.9, ease: EASE }}
                  />
                </span>
                <span className="w-[30px] text-right tabular-nums text-white/75">{s.count}</span>
              </div>
            ))}
          </div>
        </Glass>
      </motion.div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Scene 3 — Sort                                                      */
/* ------------------------------------------------------------------ */

const COLUMNS = [
  {
    id: "hot",
    label: "Ready to buy",
    color: "#ff6a3d",
    leads: [
      { name: "Priya Sharma", org: "Lotus Interiors", why: "Opened pricing twice", score: 92 },
      { name: "Arjun Mehta", org: "Mehta Clinics", why: "Replied yesterday", score: 88 },
    ],
  },
  {
    id: "warm",
    label: "Warming up",
    color: "#ffb020",
    leads: [
      { name: "Meera Nair", org: "Asha Kiran Trust", why: "Asked for a demo", score: 74 },
      { name: "Rahul Verma", org: "UrbanFit", why: "Visited 3 pages", score: 66 },
    ],
  },
  {
    id: "nurture",
    label: "Nurture",
    color: "#8b9bff",
    leads: [
      { name: "Sana Khan", org: "Bloom Café", why: "Downloaded menu", score: 41 },
      { name: "Dev Patel", org: "Patel Exports", why: "Quiet for 30 days", score: 27 },
    ],
  },
]

function ScoreRing({ score, color, delay, size }: { score: number; color: string; delay: number; size: number }) {
  const value = useCount(score, delay, 1.1)
  const r = size / 2 - 4
  const c = 2 * Math.PI * r
  return (
    <span className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="absolute inset-0 -rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.12)" strokeWidth={4} fill="none" />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={4}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - score / 100) }}
          transition={{ delay, duration: 1.1, ease: EASE }}
        />
      </svg>
      <span className="relative text-[14px] font-semibold tabular-nums text-white">{value}</span>
    </span>
  )
}

function SortScene({ tall }: { tall: boolean }) {
  return (
    <div className="absolute inset-0">
      <SceneHeading tall={tall} kicker="02 · Sort" accent="#2ee6a6">
        Sorts who to call <span className="italic text-[#2ee6a6]">while you sleep.</span>
      </SceneHeading>

      <div
        className={cn("absolute grid grid-cols-3", tall ? "gap-[12px]" : "gap-[22px]")}
        style={tall ? { left: 24, top: 250, width: 672 } : { left: 80, top: 220, width: 1120 }}
      >
        {COLUMNS.map((col, ci) => (
          <motion.div
            key={col.id}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 + ci * 0.12, duration: 0.55, ease: EASE }}
          >
            <Glass className={cn("p-[16px]", tall && "p-[12px]")} style={{ minHeight: tall ? 640 : 440 }}>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-[8px] text-[16px] font-semibold text-white">
                  <span className="size-[10px] rounded-full" style={{ background: col.color, boxShadow: `0 0 12px ${col.color}` }} />
                  {col.label}
                </span>
                <span className="text-[14px] text-white/45">{col.leads.length}</span>
              </div>
              <div className={cn("mt-[14px] space-y-[12px]", tall && "space-y-[10px]")}>
                {col.leads.map((lead, li) => {
                  const order = ci * 2 + li
                  const delay = 0.9 + order * 0.3
                  return (
                    <motion.div
                      key={lead.name}
                      initial={{ opacity: 0, y: -60, rotate: -5, scale: 0.92 }}
                      animate={{ opacity: 1, y: 0, rotate: 0, scale: 1 }}
                      transition={{ delay, duration: 0.6, ease: [0.34, 1.4, 0.64, 1] }}
                      className={cn("rounded-[16px] border border-white/10 bg-[#0d1020]/80", tall ? "p-[12px]" : "p-[14px]")}
                    >
                      <div className="flex items-center gap-[10px]">
                        <span
                          className="grid size-[40px] shrink-0 place-items-center rounded-full text-[14px] font-semibold text-[#05060d]"
                          style={{ background: col.color }}
                        >
                          {lead.name
                            .split(" ")
                            .map((p) => p[0])
                            .join("")}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-[16px] font-medium text-white">{lead.name}</span>
                          <span className="block truncate text-[13px] text-white/45">{lead.org}</span>
                        </span>
                      </div>
                      <div className="mt-[10px] flex items-center justify-between gap-[8px]">
                        <span
                          className="truncate rounded-full px-[9px] py-[4px] text-[12px]"
                          style={{ background: `${col.color}1f`, color: col.color }}
                        >
                          {lead.why}
                        </span>
                        <ScoreRing score={lead.score} color={col.color} delay={delay + 0.3} size={46} />
                      </div>
                    </motion.div>
                  )
                })}
              </div>
            </Glass>
          </motion.div>
        ))}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Scene 4 — Moments                                                   */
/* ------------------------------------------------------------------ */

const MOMENTS = [
  { day: "14", mon: "Jan", name: "Makar Sankranti", note: "Harvest wishes" },
  { day: "26", mon: "Jan", name: "Republic Day", note: "Partner note" },
  { day: "04", mon: "Mar", name: "Holi", note: "Colourful offer" },
  { day: "08", mon: "Mar", name: "Women’s Day", note: "Team shout-out" },
  { day: "08", mon: "Nov", name: "Diwali", note: "Festive offer" },
]

function MomentsScene({ tall }: { tall: boolean }) {
  const lit = useAt(1.2)
  const sparks = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => ({
        angle: (i / 22) * Math.PI * 2 + Math.random() * 0.3,
        dist: 70 + Math.random() * 110,
        size: 4 + Math.random() * 5,
        color: ["#ffb020", "#ff6a3d", "#ffe08a"][i % 3],
      })),
    [],
  )

  return (
    <div className="absolute inset-0">
      <SceneHeading tall={tall} kicker="03 · Moments" accent="#ffb020">
        It remembers every <span className="italic text-[#ffb020]">festival moment.</span>
      </SceneHeading>

      <div
        className={cn("absolute", tall ? "flex flex-col gap-[10px]" : "grid grid-cols-5 gap-[14px]")}
        style={tall ? { left: 70, top: 230, width: 580 } : { left: 100, top: 220, width: 1080 }}
      >
        {MOMENTS.map((m, i) => {
          const hero = i === MOMENTS.length - 1
          const on = hero && lit
          return (
            <motion.div
              key={m.name}
              className="relative"
              initial={{ opacity: 0, y: 40, rotateX: -30 }}
              animate={{ opacity: 1, y: on ? -12 : 0, rotateX: 0, scale: on ? 1.03 : 1 }}
              transition={{ delay: on ? 0 : 0.5 + i * 0.13, duration: 0.6, ease: EASE }}
            >
              <Glass
                className={cn(
                  "relative overflow-hidden transition-[border-color,box-shadow] duration-500",
                  tall ? "flex h-[92px] items-center gap-[14px] px-[16px]" : "h-[240px] p-[16px]",
                  on && "border-[#ffb020]/70 shadow-[0_0_60px_-6px_rgba(255,176,32,0.6)]",
                )}
              >
                <div className={cn(tall ? "w-[72px] shrink-0" : "")}>
                  <p className={cn("font-serif leading-none text-white", tall ? "text-[38px]" : "text-[48px]")}>{m.day}</p>
                  <p className="mt-[2px] text-[12px] font-semibold uppercase tracking-[0.16em] text-white/45">{m.mon}</p>
                </div>
                <div className={cn(tall ? "min-w-0 flex-1" : "mt-[22px]")}>
                  <p className="text-[16px] font-medium text-white">{m.name}</p>
                  <p className="mt-[3px] text-[12px] text-white/50">{m.note}</p>
                  <p
                    className={cn(
                      "mt-[8px] inline-flex items-center gap-[5px] rounded-full px-[9px] py-[3px] text-[11px]",
                      on ? "bg-[#ffb020] font-semibold text-[#05060d]" : "bg-white/8 text-white/55",
                    )}
                  >
                    <CalendarDays className="size-[12px]" />
                    {on ? "12 greetings drafted" : "Draft ready"}
                  </p>
                </div>
              </Glass>
              {on
                ? sparks.map((s, k) => (
                    <motion.span
                      key={k}
                      aria-hidden
                      className="absolute left-1/2 top-1/2 rounded-full"
                      style={{ width: s.size, height: s.size, background: s.color, boxShadow: `0 0 10px ${s.color}` }}
                      initial={{ x: 0, y: 0, opacity: 1 }}
                      animate={{ x: Math.cos(s.angle) * s.dist, y: Math.sin(s.angle) * s.dist, opacity: 0 }}
                      transition={{ duration: 1.1, ease: "easeOut" }}
                    />
                  ))
                : null}
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Scene 5 — Draft                                                     */
/* ------------------------------------------------------------------ */

const DRAFT: Array<{ t: string; hi?: boolean }> = [
  { t: "Hi " },
  { t: "Priya", hi: true },
  { t: ", thanks for checking our " },
  { t: "pricing", hi: true },
  { t: " again! " },
  { t: "Diwali", hi: true },
  { t: " is next week — shall we lock your festive order on " },
  { t: "Thursday", hi: true },
  { t: "? I can share a 2-minute walkthrough." },
]
const DRAFT_LEN = DRAFT.reduce((n, s) => n + s.t.length, 0)

function DraftScene({ tall }: { tall: boolean }) {
  const n = useTyped(DRAFT_LEN, 0.45, 12)
  const reasons = ["Opened pricing twice this week", "Diwali is 6 days away", "Prefers WhatsApp over email"]
  const reasonOn = [useAt(0.7), useAt(1.0), useAt(1.3)]

  let left = n
  const segments = DRAFT.map((seg, i) => {
    const take = Math.max(0, Math.min(seg.t.length, left))
    left -= take
    if (!take) return null
    const text = seg.t.slice(0, take)
    return seg.hi ? (
      <span key={i} className="rounded-[6px] bg-[#8b7cff]/25 px-[4px] text-[#c9c1ff]">
        {text}
      </span>
    ) : (
      <span key={i}>{text}</span>
    )
  })

  return (
    <div className="absolute inset-0">
      <SceneHeading tall={tall} kicker="04 · Draft" accent="#b3a9ff">
        Drafts ready by morning — <span className="italic text-[#b3a9ff]">with the reason.</span>
      </SceneHeading>

      <motion.div
        className="absolute"
        style={tall ? { left: 40, top: 240, width: 640 } : { left: 80, top: 220, width: 660 }}
        initial={{ opacity: 0, y: 30, rotateY: -12 }}
        animate={{ opacity: 1, y: 0, rotateY: 0 }}
        transition={{ delay: 0.35, duration: 0.7, ease: EASE }}
      >
        <Glass className="p-[26px]" style={{ minHeight: tall ? 360 : 400 }}>
          <div className="flex items-center justify-between gap-[12px]">
            <div className="flex items-center gap-[12px]">
              <span className="grid size-[46px] place-items-center rounded-full bg-[#ff6a3d] text-[16px] font-semibold text-[#05060d]">
                PS
              </span>
              <div>
                <p className="text-[18px] font-medium text-white">Priya Sharma</p>
                <p className="text-[14px] text-white/45">Lotus Interiors · score 92</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-[6px] rounded-full bg-[#2ee6a6]/15 px-[12px] py-[6px] text-[14px] text-[#7ff0c4]">
              <MessageCircle className="size-[15px]" />
              WhatsApp
            </span>
          </div>
          <div className="mt-[20px] rounded-[18px] rounded-tl-[6px] bg-white/[0.06] p-[20px] text-[20px] leading-[1.5] text-white/90">
            {segments}
            {n < DRAFT_LEN ? (
              <motion.span
                className="ml-[2px] inline-block h-[22px] w-[2px] translate-y-[4px] bg-[#b3a9ff]"
                animate={{ opacity: [1, 0, 1] }}
                transition={{ duration: 0.8, repeat: Infinity }}
              />
            ) : null}
          </div>
          <div className="mt-[18px] flex items-center justify-between text-[14px] text-white/40">
            <span className="inline-flex items-center gap-[8px]">
              <Sparkles className="size-[15px] text-[#b3a9ff]" />
              Drafted by Zebriyo AI · not sent yet
            </span>
            <span className="tabular-nums">{n} chars</span>
          </div>
        </Glass>
      </motion.div>

      <motion.div
        className="absolute"
        style={tall ? { left: 40, top: 640, width: 640 } : { left: 780, top: 220, width: 420 }}
        initial={{ opacity: 0, x: tall ? 0 : 30 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.8, duration: 0.6, ease: EASE }}
      >
        <Glass className="p-[24px]">
          <p className="text-[14px] font-semibold uppercase tracking-[0.18em] text-white/45">Why this message</p>
          <ul className="mt-[14px] space-y-[12px]">
            {reasons.map((reason, i) => (
              <motion.li
                key={reason}
                initial={{ opacity: 0, x: -12 }}
                animate={reasonOn[i] ? { opacity: 1, x: 0 } : { opacity: 0, x: -12 }}
                transition={{ duration: 0.4, ease: EASE }}
                className="flex items-center gap-[12px] text-[17px] text-white/85"
              >
                <span className="grid size-[26px] shrink-0 place-items-center rounded-full bg-[#8b7cff]/25 text-[#c9c1ff]">
                  <Check className="size-[15px]" />
                </span>
                {reason}
              </motion.li>
            ))}
          </ul>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.6 }}
            className="mt-[18px] flex flex-wrap gap-[8px]"
          >
            {["Warm tone", "Short", "Festive"].map((chip) => (
              <span key={chip} className="rounded-full border border-white/15 px-[12px] py-[5px] text-[14px] text-white/60">
                {chip}
              </span>
            ))}
          </motion.div>
        </Glass>
      </motion.div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Scene 6 — Approve                                                   */
/* ------------------------------------------------------------------ */

const CARD_W = 600
const CARD_H = 340
const APPROVE_AT = { x: 28 + 82, y: CARD_H - 28 - 27 }

function ApproveScene({ tall }: { tall: boolean }) {
  const clicked = useAt(1.35)
  const steps = [
    { at: useAt(1.7), icon: CheckCheck, text: "WhatsApp delivered", time: "10:42", color: "#2ee6a6" },
    { at: useAt(2.05), icon: CheckCheck, text: "Read by Priya", time: "10:44", color: "#3d9bff" },
    { at: useAt(2.4), icon: Mail, text: "Email nudge scheduled · Thu 10:00", time: "auto", color: "#ffb020" },
    { at: useAt(2.75), icon: History, text: "Saved to lead history", time: "logged", color: "#b3a9ff" },
  ]
  const confetti = useMemo(
    () =>
      Array.from({ length: 30 }, (_, i) => ({
        angle: -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.6,
        dist: 90 + Math.random() * 170,
        size: 6 + Math.random() * 6,
        rot: Math.random() * 360,
        color: ["#2ee6a6", "#ffb020", "#e23d12", "#8fa6ff", "#ff6fa0"][i % 5],
      })),
    [],
  )

  return (
    <div className="absolute inset-0">
      <SceneHeading tall={tall} kicker="05 · Approve" accent="#2ee6a6">
        Sends only after <span className="italic text-[#2ee6a6]">your yes.</span>
      </SceneHeading>

      <motion.div
        className="absolute"
        style={tall ? { left: 60, top: 240, width: CARD_W, height: CARD_H } : { left: 80, top: 230, width: CARD_W, height: CARD_H }}
        initial={{ opacity: 0, y: 30, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ delay: 0.3, duration: 0.6, ease: EASE }}
      >
        <Glass
          className={cn(
            "relative size-full p-[28px] transition-[border-color,box-shadow] duration-500",
            clicked && "border-[#2ee6a6]/60 shadow-[0_0_70px_-10px_rgba(46,230,166,0.55)]",
          )}
        >
          <div className="flex items-center justify-between">
            <p className="text-[14px] font-semibold uppercase tracking-[0.18em] text-white/45">Draft to approve · 1 of 4</p>
            <AnimatePresence mode="wait">
              {clicked ? (
                <motion.span
                  key="ok"
                  initial={{ opacity: 0, scale: 0.7 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="inline-flex items-center gap-[6px] rounded-full bg-[#2ee6a6] px-[12px] py-[5px] text-[14px] font-semibold text-[#05060d]"
                >
                  <Check className="size-[15px]" />
                  Sent
                </motion.span>
              ) : (
                <motion.span key="wait" className="text-[14px] text-white/45">
                  Waiting for you
                </motion.span>
              )}
            </AnimatePresence>
          </div>
          <p className="mt-[16px] text-[19px] font-medium text-white">Priya Sharma · Lotus Interiors</p>
          <p className="mt-[8px] line-clamp-3 text-[17px] leading-[1.5] text-white/65">
            Hi Priya, thanks for checking our pricing again! Diwali is next week — shall we lock your festive order on
            Thursday?
          </p>
          <div className="absolute bottom-[28px] left-[28px] flex gap-[12px]">
            <motion.span
              animate={clicked ? { scale: [1, 0.88, 1.05, 1] } : { scale: 1 }}
              transition={{ duration: 0.45 }}
              className={cn(
                "grid h-[54px] w-[164px] place-items-center rounded-[14px] text-[18px] font-semibold transition-colors duration-300",
                clicked ? "bg-[#2ee6a6] text-[#05060d] shadow-[0_0_30px_rgba(46,230,166,0.6)]" : "bg-white text-[#05060d]",
              )}
            >
              {clicked ? "Approved" : "Approve"}
            </motion.span>
            <span className="grid h-[54px] w-[110px] place-items-center rounded-[14px] border border-white/20 text-[17px] text-white/80">
              Edit
            </span>
            <span className="grid h-[54px] w-[110px] place-items-center rounded-[14px] border border-white/20 text-[17px] text-white/80">
              Skip
            </span>
          </div>

          {clicked ? (
            <motion.span
              aria-hidden
              className="absolute size-[60px] rounded-full border-2 border-[#2ee6a6]"
              style={{ left: APPROVE_AT.x - 30, top: APPROVE_AT.y - 30 }}
              initial={{ scale: 0.6, opacity: 1 }}
              animate={{ scale: 4, opacity: 0 }}
              transition={{ duration: 0.9, ease: "easeOut" }}
            />
          ) : null}

          {clicked
            ? confetti.map((p, i) => (
                <motion.span
                  key={i}
                  aria-hidden
                  className="absolute rounded-[2px]"
                  style={{ left: APPROVE_AT.x, top: APPROVE_AT.y, width: p.size, height: p.size * 0.6, background: p.color }}
                  initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }}
                  animate={{
                    x: Math.cos(p.angle) * p.dist,
                    y: [0, Math.sin(p.angle) * p.dist, Math.sin(p.angle) * p.dist + 80],
                    opacity: [1, 1, 0],
                    rotate: p.rot,
                  }}
                  transition={{ duration: 1.4, ease: "easeOut" }}
                />
              ))
            : null}

          <motion.div
            aria-hidden
            className="absolute z-10"
            initial={{ left: CARD_W + 140, top: CARD_H + 110, opacity: 0 }}
            animate={{
              left: APPROVE_AT.x - 6,
              top: APPROVE_AT.y - 4,
              opacity: 1,
              scale: clicked ? [1, 0.8, 1] : 1,
            }}
            transition={{
              default: { delay: 0.35, duration: 0.7, ease: [0.65, 0, 0.35, 1] },
              scale: { duration: 0.22 },
            }}
          >
            <MousePointer2 className="size-[34px] fill-white text-[#05060d] drop-shadow-[0_6px_12px_rgba(0,0,0,0.6)]" />
          </motion.div>
        </Glass>
      </motion.div>

      <div
        className="absolute"
        style={tall ? { left: 60, top: 610, width: CARD_W } : { left: 740, top: 230, width: 460 }}
      >
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="text-[14px] font-semibold uppercase tracking-[0.18em] text-white/45"
        >
          What happens next
        </motion.p>
        <ul className="relative mt-[16px] space-y-[12px]">
          {steps.map((step) => {
            const Icon = step.icon
            return (
              <motion.li
                key={step.text}
                initial={{ opacity: 0, x: 24 }}
                animate={step.at ? { opacity: 1, x: 0 } : { opacity: 0.18, x: 0 }}
                transition={{ duration: 0.45, ease: EASE }}
              >
                <Glass className="flex items-center gap-[14px] px-[18px] py-[14px]">
                  <span
                    className="grid size-[36px] shrink-0 place-items-center rounded-full"
                    style={{ background: `${step.color}26`, color: step.color }}
                  >
                    <Icon className="size-[18px]" />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[17px] text-white/90">{step.text}</span>
                  <span className="text-[13px] tabular-nums text-white/40">{step.time}</span>
                </Glass>
              </motion.li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Scene 7 — Results                                                   */
/* ------------------------------------------------------------------ */

function Stat({ to, suffix, label, delay, tall }: { to: number; suffix?: string; label: string; delay: number; tall: boolean }) {
  const value = useCount(to, delay, 1.5)
  return (
    <motion.div
      initial={{ opacity: 0, y: 26 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: delay - 0.2, duration: 0.55, ease: EASE }}
    >
      <Glass className={cn("text-center", tall ? "px-[12px] py-[20px]" : "px-[24px] py-[26px]")}>
        <p className={cn("font-serif leading-none text-white tabular-nums", tall ? "text-[48px]" : "text-[62px]")}>
          {value}
          <span className="text-[0.55em] text-white/70">{suffix}</span>
        </p>
        <p className="mt-[10px] text-[15px] text-white/55">{label}</p>
      </Glass>
    </motion.div>
  )
}

function ResultsScene({ tall }: { tall: boolean }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center px-[50px] text-center">
      <motion.div
        initial={{ opacity: 0, scale: 0.6, rotate: -12 }}
        animate={{ opacity: 1, scale: 1, rotate: 0 }}
        transition={{ duration: 0.8, ease: [0.34, 1.56, 0.64, 1] }}
      >
        <img
          src={publicUrl("favicon.svg")}
          alt=""
          className="size-[64px] rounded-[18px] shadow-[0_0_50px_rgba(61,101,245,0.6)] ring-1 ring-white/25"
        />
      </motion.div>
      <div className={cn("mt-[26px] font-serif leading-[0.98] tracking-[-0.035em]", tall ? "text-[48px]" : "text-[68px]")}>
        {["Your sales guy.", "Works 24/7. Never sleeps."].map((line, i) => (
          <motion.p
            key={line}
            initial={{ opacity: 0, y: 30, filter: "blur(12px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ delay: 0.3 + i * 0.35, duration: 0.8, ease: EASE }}
            className={cn(
              i === 1
                ? "bg-[linear-gradient(90deg,#ffb020,#e23d12_45%,#8fa6ff)] bg-clip-text italic text-transparent"
                : "text-white",
            )}
          >
            {line}
          </motion.p>
        ))}
      </div>
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2 }}
        className="mt-[16px] max-w-[34ch] text-[18px] text-white/60"
      >
        Leads in overnight. Drafts ready by morning. You only approve.
      </motion.p>
      <div className={cn("mt-[40px] grid grid-cols-3", tall ? "w-[640px] gap-[12px]" : "w-[820px] gap-[20px]")}>
        <Stat to={24} suffix="/7" label="always on" delay={0.9} tall={tall} />
        <Stat to={12} label="meetings this week" delay={1.1} tall={tall} />
        <Stat to={9} suffix=" hrs" label="saved every week" delay={1.3} tall={tall} />
      </div>
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.7 }}
        className="mt-[16px] text-[13px] text-white/35"
      >
        Illustrative numbers.
      </motion.p>
    </div>
  )
}

function SceneView({ id, tall }: { id: SceneId; tall: boolean }) {
  if (id === "ask") return <AskScene tall={tall} />
  if (id === "connect") return <ConnectScene tall={tall} />
  if (id === "sort") return <SortScene tall={tall} />
  if (id === "moments") return <MomentsScene tall={tall} />
  if (id === "draft") return <DraftScene tall={tall} />
  if (id === "approve") return <ApproveScene tall={tall} />
  return <ResultsScene tall={tall} />
}

/* ------------------------------------------------------------------ */
/* Player controls                                                     */
/* ------------------------------------------------------------------ */

function Segment({
  time,
  index,
  active,
  onSeek,
}: {
  time: MotionValue<number>
  index: number
  active: boolean
  onSeek: (index: number) => void
}) {
  const start = STARTS[index]
  const dur = SCENES[index].dur
  const width = useTransform(time, (v) => `${Math.min(1, Math.max(0, (v - start) / dur)) * 100}%`)
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={() => onSeek(index)}
      className="group min-w-0 flex-1 cursor-pointer py-0.5 text-left"
      title={SCENES[index].label}
    >
      <span className="block h-[3px] overflow-hidden rounded-full bg-white/15">
        <motion.span className="block h-full rounded-full bg-[linear-gradient(90deg,#3d65f5,#e23d12)]" style={{ width }} />
      </span>
      <span
        className={cn(
          "mt-1 hidden truncate text-[10px] font-medium lg:block",
          active ? "text-white" : "text-white/40 group-hover:text-white/75",
        )}
      >
        {SCENES[index].label}
      </span>
    </button>
  )
}

/* ------------------------------------------------------------------ */
/* Hero                                                                */
/* ------------------------------------------------------------------ */

export function CinematicAgentHero() {
  const reduce = useReducedMotion() ?? false
  const frameRef = useRef<HTMLDivElement>(null)
  const inView = useInView(frameRef, { amount: 0.25 })
  const [playing, setPlaying] = useState(!reduce)
  const [scene, setScene] = useState(reduce ? SCENES.length - 1 : 0)
  const [epoch, setEpoch] = useState(0)
  const sceneRef = useRef(scene)
  const time = useMotionValue(STARTS[scene])
  const timeLabel = useTransform(time, (v) => fmt(v))
  const { ref: sizeRef, tall, dims, scale } = useStageSize()

  const px = useMotionValue(0)
  const py = useMotionValue(0)
  const rotateX = useSpring(useTransform(py, (v) => v * -6), { stiffness: 70, damping: 18 })
  const rotateY = useSpring(useTransform(px, (v) => v * 8), { stiffness: 70, damping: 18 })

  const running = playing && inView

  useAnimationFrame((_, delta) => {
    if (!running) return
    let next = time.get() + Math.min(delta, 100) / 1000
    if (next >= TOTAL) next -= TOTAL
    time.set(next)
    const idx = sceneAt(next)
    if (idx !== sceneRef.current) {
      sceneRef.current = idx
      setScene(idx)
    }
  })

  function seek(index: number) {
    time.set(STARTS[index])
    sceneRef.current = index
    setScene(index)
    setEpoch((value) => value + 1)
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (reduce) return
    const rect = event.currentTarget.getBoundingClientRect()
    px.set((event.clientX - rect.left) / rect.width - 0.5)
    py.set((event.clientY - rect.top) / rect.height - 0.5)
  }

  function onPointerLeave() {
    px.set(0)
    py.set(0)
  }

  const current = SCENES[scene]

  return (
    <MotionConfig reducedMotion="user">
      <div
        ref={frameRef}
        className="relative h-[100svh] w-full overflow-hidden bg-[#05060d] text-white"
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
      >
        <h1 className="sr-only">
          AI Sales Agent India — WhatsApp follow-up automation, email sequences, and lead nurturing that never
          sleeps.
        </h1>

        {/* Full-bleed video stage */}
        <div ref={sizeRef} className="absolute inset-0">
          <div
            className="absolute left-1/2 top-1/2 origin-center"
            style={{
              width: dims.w,
              height: dims.h,
              transform: `translate(-50%, -50%) scale(${scale})`,
            }}
          >
            <AuroraField accent={current.accent} running={running && !reduce} w={dims.w} h={dims.h} scale={scale} />

            <div className="absolute inset-0" style={{ perspective: 1600 }}>
              <motion.div
                className="absolute inset-0"
                style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
              >
                <AnimatePresence>
                  <motion.div
                    key={`${scene}-${epoch}-${tall ? "t" : "w"}`}
                    className="absolute inset-0"
                    initial={{ opacity: 0, scale: 1.04, filter: "blur(14px)" }}
                    animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                    exit={{ opacity: 0, scale: 0.97, filter: "blur(12px)" }}
                    transition={{ duration: 0.28, ease: EASE }}
                  >
                    {/* Shrink UI so it stays inside the cover crop */}
                    <div className="absolute inset-0 origin-center scale-[0.86]">
                      <SceneView id={current.id} tall={tall} />
                    </div>
                  </motion.div>
                </AnimatePresence>
              </motion.div>
            </div>
          </div>
        </div>

        {/* Soft edge vignette so controls stay readable */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgba(5,6,13,0.35)_0%,transparent_14%,transparent_72%,rgba(5,6,13,0.92)_100%)]"
        />

        {/* Overlay chrome */}
        <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-end px-4 pt-[4.75rem] sm:px-6">
          <span className="flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.18em] text-white/50">
            <span className={cn("size-1.5 rounded-full", running ? "bg-[#e23d12]" : "bg-white/30")} />
            {String(scene + 1).padStart(2, "0")} / {String(SCENES.length).padStart(2, "0")} · {current.label}
          </span>
        </div>

        <div className="pointer-events-auto absolute inset-x-0 bottom-0 px-4 pb-3 sm:px-6 sm:pb-3.5">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-4">
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              <button
                type="button"
                onClick={() => setPlaying((value) => !value)}
                className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-full bg-white text-[#05060d] transition-transform hover:scale-105"
                aria-label={playing ? "Pause" : "Play"}
              >
                {playing ? <Pause className="size-3.5" /> : <Play className="size-3.5 translate-x-px" />}
              </button>
              <div className="flex min-w-0 flex-1 gap-1" role="tablist" aria-label="Chapters">
                {SCENES.map((item, index) => (
                  <Segment key={item.id} time={time} index={index} active={index === scene} onSeek={seek} />
                ))}
              </div>
              <span className="shrink-0 text-[11px] tabular-nums text-white/55">
                <motion.span>{timeLabel}</motion.span> / {fmt(TOTAL)}
              </span>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Button href="/crm" jelly variant="light">
                Open the agent
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
              <Button href="/#contact" variant="night" pill>
                Talk to us
              </Button>
            </div>
          </div>
        </div>
      </div>
    </MotionConfig>
  )
}
