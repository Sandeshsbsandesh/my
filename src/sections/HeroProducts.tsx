import { useEffect, useState } from "react"
import { motion, useReducedMotion } from "framer-motion"
import { ArrowRight, Check, Code2, Megaphone, MessageCircle, Sparkles } from "lucide-react"
import { Button } from "../components/Button"
import { cn } from "../lib/cn"

const EASE = [0.16, 1, 0.3, 1] as const
const SPRING = { type: "spring" as const, stiffness: 260, damping: 22 }
const URL_TEXT = "yourbusiness.in"
const DRAFT = "Hi Meera, sharing the school-fees proposal we discussed. Free for a quick call Thursday?"
const LOOP_MS = 3400

/** Timeline in ms for one demo pass. Agent card lands by ~100ms. */
const STEPS = [0, 80, 100, 280, 450, 650, 900, 1200, 1600, 1900, 2300]

function useSteps(run: boolean) {
  const reduce = useReducedMotion()
  const [step, setStep] = useState(0)
  const [pass, setPass] = useState(0)

  useEffect(() => {
    if (reduce) {
      setStep(STEPS.length - 1)
      return
    }
    if (!run) {
      setStep(0)
      return
    }
    const timers = STEPS.map((at, i) => window.setTimeout(() => setStep(i), at))
    const loop = window.setTimeout(() => setPass((p) => p + 1), LOOP_MS)
    return () => {
      timers.forEach(window.clearTimeout)
      window.clearTimeout(loop)
    }
  }, [run, reduce, pass])

  return step
}

function useTyped(text: string, start: boolean, speed = 26) {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!start) {
      setN(0)
      return
    }
    setN(0)
    const id = window.setInterval(() => setN((v) => (v >= text.length ? v : v + 1)), speed)
    return () => window.clearInterval(id)
  }, [start, text, speed])
  return text.slice(0, n)
}

function ProductStage({ run }: { run: boolean }) {
  const reduce = useReducedMotion()
  const step = useSteps(run)
  const url = useTyped(URL_TEXT, step >= 2 && step < 10)
  const draft = useTyped(DRAFT, step >= 3 && step < 10, 14)
  const live = step >= 1 && !reduce

  return (
    <div className="relative mx-auto aspect-[10/9] w-full max-w-[520px] [perspective:1600px]">
      <motion.div
        aria-hidden
        className="absolute inset-[6%] rounded-full bg-[radial-gradient(circle,rgba(240,68,32,0.22),transparent_68%)] blur-3xl"
        animate={run ? { scale: [0.88, 1.08, 0.94], opacity: [0.45, 0.95, 0.55] } : { opacity: 0 }}
        transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut" }}
      />

      {/* Website card */}
      <motion.div
        className="absolute left-0 top-[4%] w-[78%] overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-[0_40px_80px_-40px_rgba(16,19,27,0.55)]"
        initial={false}
        animate={
          step >= 1
            ? {
                opacity: 1,
                y: live ? [0, -6, 0] : 0,
                rotateX: 0,
                rotateY: -7,
                scale: 1,
              }
            : { opacity: 0, y: 56, rotateX: 22, rotateY: -7, scale: 0.94 }
        }
        transition={
          step >= 1
            ? {
                opacity: { duration: 0.7, ease: EASE },
                y: step >= 5 ? { duration: 5.5, repeat: Infinity, ease: "easeInOut" } : { duration: 0.85, ease: EASE },
                rotateX: { duration: 0.85, ease: EASE },
                scale: SPRING,
              }
            : { duration: 0.4 }
        }
        style={{ transformStyle: "preserve-3d", transformOrigin: "50% 80%" }}
      >
        <div className="flex items-center gap-1.5 border-b border-ink/8 bg-[#faf8f3] px-3 py-2.5">
          <span className="size-2 rounded-full bg-[#ff5f57]/70" />
          <span className="size-2 rounded-full bg-[#febc2e]/70" />
          <span className="size-2 rounded-full bg-[#28c840]/70" />
          <span className="ml-2 flex h-5 min-w-[9.5rem] items-center rounded-full bg-ink/[0.05] px-2.5 font-mono text-[10px] text-muted">
            {url || (step >= 2 ? "" : "…")}
            {step >= 2 && url.length < URL_TEXT.length ? (
              <span className="ml-0.5 inline-block h-3 w-px animate-pulse bg-[#F04420]" />
            ) : null}
          </span>
        </div>
        <div className="space-y-3 p-5">
          <motion.p
            className="font-serif text-[1.7rem] leading-[1] tracking-[-0.03em] text-ink"
            initial={false}
            animate={step >= 3 ? { opacity: 1, y: 0, filter: "blur(0px)" } : { opacity: 0, y: 16, filter: "blur(6px)" }}
            transition={{ duration: 0.65, ease: EASE }}
          >
            Asha Kiran <span className="italic text-[#F04420]">Trust</span>
          </motion.p>
          <motion.div
            className="relative flex items-center gap-2"
            initial={false}
            animate={step >= 4 ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
            transition={{ duration: 0.5, ease: EASE }}
          >
            <span className="relative overflow-hidden rounded-full bg-ink px-3.5 py-1.5 text-[11px] font-medium text-paper">
              Enquire now
              {step >= 6 ? (
                <>
                  <motion.span
                    className="absolute inset-0 rounded-full bg-[#F04420]/25"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: [0, 1, 0] }}
                    transition={{ duration: 0.55 }}
                  />
                  <motion.span
                    className="pointer-events-none absolute inset-0 rounded-full border-2 border-[#F04420]"
                    initial={{ opacity: 1, scale: 1 }}
                    animate={{ opacity: 0, scale: 1.75 }}
                    transition={{ duration: 0.7, ease: EASE }}
                  />
                </>
              ) : null}
            </span>
            <span className="rounded-full border border-ink/15 px-3 py-1.5 text-[11px] text-ink-soft">Donate</span>
            {step >= 5 && step < 7 ? (
              <motion.span
                aria-hidden
                className="pointer-events-none absolute left-[4.2rem] top-[1.15rem] z-10 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ink/40 bg-white shadow"
                initial={{ opacity: 0, scale: 0.4, x: 28, y: -18 }}
                animate={
                  step >= 6
                    ? { opacity: [1, 1, 0], scale: [1, 0.85, 0.7], x: 0, y: 0 }
                    : { opacity: 1, scale: 1, x: 10, y: -8 }
                }
                transition={{ duration: step >= 6 ? 0.45 : 0.55, ease: EASE }}
              />
            ) : null}
          </motion.div>
          <div className="grid grid-cols-3 gap-2 pt-1">
            {[0, 1, 2].map((i) => (
              <motion.span
                key={i}
                className="h-14 overflow-hidden rounded-lg bg-[linear-gradient(160deg,#efe6da,#f6efe6)]"
                initial={false}
                animate={step >= 5 ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 14, scale: 0.92 }}
                transition={{ ...SPRING, delay: 0.05 + i * 0.1 }}
              >
                <motion.span
                  aria-hidden
                  className="block h-full w-full bg-[linear-gradient(110deg,transparent_30%,rgba(255,255,255,0.55)_50%,transparent_70%)]"
                  animate={step >= 5 ? { x: ["-120%", "120%"] } : { x: "-120%" }}
                  transition={{ duration: 1.4, delay: 0.35 + i * 0.12, ease: "easeInOut" }}
                />
              </motion.span>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Lead particle trail */}
      {step >= 6 && step < 8 ? (
        <>
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              aria-hidden
              className="absolute z-20 rounded-full bg-[#F04420]"
              style={{ width: 10 - i * 2, height: 10 - i * 2 }}
              initial={{ left: "20%", top: "36%", opacity: 0, scale: 0.4 }}
              animate={{
                left: ["20%", "46%", "62%"],
                top: ["36%", "44%", "60%"],
                opacity: [0, 1, 0],
                scale: [0.5, 1, 0.3],
              }}
              transition={{ duration: 0.85, delay: i * 0.07, ease: "easeInOut" }}
            />
          ))}
        </>
      ) : null}

      {/* Agent card — arrives ~0.1s into the product demo */}
      <motion.div
        className="absolute bottom-0 right-0 z-10 w-[72%] rounded-2xl bg-[#10131b] p-4 text-paper shadow-[0_40px_80px_-30px_rgba(16,19,27,0.8)] ring-1 ring-white/10"
        initial={false}
        animate={
          step >= 2
            ? {
                opacity: 1,
                x: 0,
                y: live ? [0, -5, 0] : 0,
                rotate: -1.5,
                scale: 1,
              }
            : { opacity: 0, x: 72, y: 24, rotate: 6, scale: 0.92 }
        }
        transition={
          step >= 2
            ? {
                opacity: { duration: 0.28, ease: EASE },
                x: { ...SPRING, stiffness: 320, damping: 24 },
                rotate: SPRING,
                scale: SPRING,
                y: step >= 9 ? { duration: 4.8, repeat: Infinity, ease: "easeInOut", delay: 0.2 } : { duration: 0.35 },
              }
            : { duration: 0.2 }
        }
      >
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-paper/50">
            <motion.span
              animate={step >= 2 ? { rotate: [0, 18, -10, 0] } : { rotate: 0 }}
              transition={{ duration: 0.8, delay: 0.05 }}
            >
              <Sparkles className="size-3 text-[#F04420]" />
            </motion.span>
            AI Sales Agent
          </span>
          <motion.span
            className="flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-paper/70"
            initial={false}
            animate={step >= 2 ? { scale: [0.8, 1.08, 1], opacity: 1 } : { scale: 0.8, opacity: 0 }}
            transition={{ duration: 0.28, delay: 0.06 }}
          >
            <MessageCircle className="size-3" /> New lead
          </motion.span>
        </div>
        <motion.p
          className="mt-2.5 text-sm font-medium"
          initial={false}
          animate={step >= 2 ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
          transition={{ delay: 0.08, duration: 0.28 }}
        >
          Meera Nair · Asha Kiran Trust
        </motion.p>
        <p className="mt-1.5 min-h-[2.8rem] text-[12px] leading-snug text-paper/65">
          {draft}
          {step >= 3 && draft.length < DRAFT.length ? (
            <span className="ml-0.5 inline-block h-3 w-px animate-pulse bg-[#F04420]/80" />
          ) : null}
        </p>
        <div className="mt-3 flex items-center gap-2">
          <motion.span
            className={cn(
              "relative flex items-center gap-1 overflow-hidden rounded-full px-3 py-1 text-[11px] font-semibold",
              step >= 9 ? "bg-[#2f9e6b] text-white" : "bg-paper text-ink",
            )}
            animate={
              step === 8
                ? { scale: [1, 0.88, 1.04, 1] }
                : step >= 9
                  ? { scale: 1 }
                  : { scale: 1 }
            }
            transition={{ duration: 0.4 }}
          >
            {step >= 9 ? (
              <motion.span
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={SPRING}
              >
                <Check className="size-3" />
              </motion.span>
            ) : null}
            {step >= 9 ? "Sent" : "Approve"}
          </motion.span>
          <span className="rounded-full border border-white/20 px-3 py-1 text-[11px] text-paper/70">Edit</span>
          <span className="ml-auto text-[10px] text-paper/40">2:14 AM</span>
        </div>
      </motion.div>

      {/* Floating chips */}
      <motion.div
        className="absolute -left-3 bottom-[22%] z-20 flex items-center gap-2 rounded-full border border-ink/10 bg-white px-3 py-1.5 text-[11px] font-medium text-ink shadow-[0_14px_30px_-18px_rgba(16,19,27,0.6)]"
        initial={false}
        animate={
          step >= 5
            ? { opacity: 1, x: 0, y: [0, -7, 0], scale: 1 }
            : { opacity: 0, x: -16, y: 12, scale: 0.88 }
        }
        transition={
          step >= 5
            ? {
                opacity: { duration: 0.45, ease: EASE },
                x: SPRING,
                scale: SPRING,
                y: { duration: 3.6, repeat: Infinity, ease: "easeInOut" },
              }
            : { duration: 0.3 }
        }
      >
        <span className="size-1.5 rounded-full bg-[#2f9e6b]" /> Preview ready in 24h
      </motion.div>
      <motion.div
        className="absolute right-[4%] top-0 z-20 flex items-center gap-2 rounded-full bg-[#F04420] px-3 py-1.5 text-[11px] font-semibold text-white shadow-[0_14px_30px_-14px_rgba(240,68,32,0.8)]"
        initial={false}
        animate={
          step >= 9
            ? { opacity: 1, y: [0, 6, 0], scale: 1 }
            : { opacity: 0, y: -16, scale: 0.86 }
        }
        transition={
          step >= 9
            ? {
                opacity: { duration: 0.45, ease: EASE },
                scale: SPRING,
                y: { duration: 3.2, repeat: Infinity, ease: "easeInOut", delay: 0.2 },
              }
            : { duration: 0.3 }
        }
      >
        <span className="relative flex size-1.5">
          <span className="absolute inset-0 animate-ping rounded-full bg-white" />
          <span className="relative size-1.5 rounded-full bg-white" />
        </span>
        Following up 24/7
      </motion.div>
    </div>
  )
}

const LINE_1 = ["Your", "Vision."]
const LINE_2 = ["Our", "Digital", "Expertise."]
const KEYWORD = "sales that never sleeps"

const SUITE = [
  {
    id: "websites",
    label: "Websites",
    href: "/start",
    tone: "paper" as const,
    icon: "dot" as const,
  },
  {
    id: "marketing",
    label: "Digital Marketing",
    href: "/digital-marketing",
    tone: "heat" as const,
    icon: "megaphone" as const,
  },
  {
    id: "agent",
    label: "AI Sales Agent",
    href: "/ai-sales-agent",
    tone: "ink" as const,
    icon: "sparkles" as const,
  },
  {
    id: "software",
    label: "Custom Software",
    href: "/custom-software",
    tone: "soft" as const,
    icon: "code" as const,
  },
]

function SuiteIcon({ kind }: { kind: (typeof SUITE)[number]["icon"] }) {
  if (kind === "megaphone") return <Megaphone className="size-2.5 shrink-0" aria-hidden />
  if (kind === "sparkles") return <Sparkles className="size-2.5 shrink-0" aria-hidden />
  if (kind === "code") return <Code2 className="size-2.5 shrink-0" aria-hidden />
  return <span className="size-1.5 shrink-0 rounded-full bg-current" aria-hidden />
}

/** First hero slide: what Zebriyo sells, shown — not just told. Replays every time it comes on screen. */
export function HeroProducts({ run, previewHref }: { run: boolean; previewHref: string }) {
  const reduce = useReducedMotion()
  const [cycle, setCycle] = useState(0)
  /** Extra top shift on short mobile viewports (Android 3-button nav shrinks height). */
  const [suiteShift, setSuiteShift] = useState(0)

  useEffect(() => {
    if (run) setCycle((c) => c + 1)
  }, [run])

  useEffect(() => {
    const measure = () => {
      const w = window.innerWidth
      if (w >= 1024) {
        setSuiteShift(0)
        return
      }
      const h = window.visualViewport?.height ?? window.innerHeight
      // Tall / fullscreen / gesture nav → little or no shift. Short usable height → pull suite down.
      const ratio = h / Math.max(w, 1)
      let shift = 0
      if (h <= 780) shift = 12
      if (h <= 720) shift = 20
      if (h <= 680) shift = 28
      if (h <= 640) shift = 36
      // Compact portrait (button nav often lands here): add a bit more from ratio
      if (ratio < 1.85) shift += Math.round((1.85 - ratio) * 22)
      setSuiteShift(Math.min(48, Math.max(0, shift)))
    }
    measure()
    window.addEventListener("resize", measure, { passive: true })
    window.visualViewport?.addEventListener("resize", measure)
    return () => {
      window.removeEventListener("resize", measure)
      window.visualViewport?.removeEventListener("resize", measure)
    }
  }, [])

  const word = (w: string, i: number) => (
    <span key={`${w}-${i}`} className="mr-[0.22em] inline-block overflow-hidden pb-[0.08em] align-top">
      <motion.span
        className="inline-block"
        initial={reduce ? false : { y: "110%" }}
        animate={{ y: 0 }}
        transition={{ duration: 0.85, delay: 0.15 + i * 0.07, ease: EASE }}
      >
        {w}
      </motion.span>
    </span>
  )

  return (
    <div
      className="hero-suite-stage absolute inset-x-0 top-0 bottom-[6.75rem] flex items-start lg:items-center"
      style={{ paddingTop: suiteShift ? `calc(0.35rem + ${suiteShift}px)` : undefined }}
    >
      <div className="wrap grid w-full items-start gap-8 pt-1 lg:items-center lg:gap-10 lg:pt-0 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        <div key={cycle}>
          <motion.div
            className="max-w-xl"
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: EASE }}
          >
            <p className="mb-1.5 text-[9px] font-semibold uppercase tracking-[0.16em] text-ink/40">
              Zebriyo suite
            </p>
            <div
              className="flex max-w-full flex-wrap gap-1.5 sm:inline-flex sm:flex-nowrap sm:gap-0 sm:overflow-hidden sm:rounded-full sm:border sm:border-ink/[0.08] sm:bg-[#f3f0e8]/80 sm:shadow-[0_10px_24px_-22px_rgba(16,19,27,0.3)]"
              role="list"
              aria-label="Zebriyo products"
            >
              {SUITE.map((item, i) => (
                <motion.a
                  key={item.id}
                  href={item.href}
                  role="listitem"
                  className={cn(
                    "flex min-w-0 items-center gap-1.5 rounded-full border border-ink/[0.08] px-2.5 py-1.5 transition sm:rounded-none sm:border-0 sm:px-3",
                    item.tone === "paper" && "bg-[#faf7f1] text-ink hover:bg-[#fff8f1]",
                    item.tone === "soft" && "bg-ink/[0.05] text-ink hover:bg-ink/[0.08]",
                    item.tone === "heat" && "bg-[#F04420]/10 text-ink hover:bg-[#F04420]/16",
                    item.tone === "ink" && "bg-ink/[0.88] text-[#f3f0e8] hover:bg-ink",
                    i > 0 && "sm:border-l sm:border-ink/[0.07]",
                  )}
                  initial={reduce ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: 0.06 + i * 0.08, ease: EASE }}
                >
                  <span
                    className={cn(
                      "grid size-4 shrink-0 place-items-center rounded-full",
                      item.tone === "ink"
                        ? "bg-[#F04420]/20 text-[#ff8f70]"
                        : "bg-[#F04420]/12 text-[#F04420]",
                    )}
                  >
                    <SuiteIcon kind={item.icon} />
                  </span>
                  <span className="text-[9px] font-semibold uppercase tracking-[0.1em] sm:truncate sm:text-[10px] sm:tracking-[0.12em]">
                    {item.label}
                  </span>
                </motion.a>
              ))}
            </div>
          </motion.div>

          <h1 className="mt-6 text-left font-serif text-[clamp(2.4rem,5.4vw,4.6rem)] font-medium leading-[1.02] tracking-[-0.03em] text-ink">
            <span className="block">{LINE_1.map((w, i) => word(w, i))}</span>
            <span className="block">{LINE_2.map((w, i) => word(w, i + LINE_1.length))}</span>
          </h1>

          <motion.p
            className="mt-5 max-w-[44ch] text-base leading-relaxed text-ink-soft sm:text-lg"
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.75, ease: EASE }}
          >
            One stack: a site that converts, campaigns that grow reach, and an agent that follows up.
          </motion.p>

          <motion.p
            className="mt-3"
            initial={reduce ? false : { opacity: 0, y: 22, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.75, delay: 0.95, ease: EASE }}
          >
            <span className="hero-keyword">
              <span className="hero-keyword-live" aria-hidden="true">
                <span className="hero-keyword-live-ping" />
                <span className="hero-keyword-live-dot" />
              </span>
              <span className="hero-keyword-text">{KEYWORD}</span>
            </span>
          </motion.p>

          <motion.div
            className="mt-7 flex flex-col gap-3 sm:flex-row"
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.9, ease: EASE }}
          >
            <Button href={previewHref} jelly className="w-full sm:w-auto">
              Get my free preview
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
            <Button href="/ai-sales-agent" variant="secondary" pill className="w-full sm:w-auto">
              See the AI Sales Agent
            </Button>
          </motion.div>

          <motion.ul
            className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-soft"
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 1.1 }}
          >
            {["Preview in 24 hours", "Follow-ups 24/7", "Nothing sends without your yes"].map((t) => (
              <li key={t} className="flex items-center gap-1.5">
                <Check className="size-4 text-[#2f9e6b]" aria-hidden /> {t}
              </li>
            ))}
          </motion.ul>
        </div>

        <div className="hidden lg:block">
          <ProductStage run={run} />
        </div>
      </div>
    </div>
  )
}
