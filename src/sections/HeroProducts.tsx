import { useEffect, useState } from "react"
import { motion, useReducedMotion } from "framer-motion"
import { ArrowRight, Check, MessageCircle, Sparkles } from "lucide-react"
import { Button } from "../components/Button"
import { cn } from "../lib/cn"

const EASE = [0.16, 1, 0.3, 1] as const
const URL_TEXT = "yourbusiness.in"
const DRAFT = "Hi Meera, sharing the school-fees proposal we discussed. Free for a quick call Thursday?"

/** Timeline in ms for the right-hand demo. Index = step number. */
const STEPS = [0, 350, 1100, 1500, 1850, 2400, 3000, 3500, 4700, 5100]

function useSteps(run: boolean) {
  const reduce = useReducedMotion()
  const [step, setStep] = useState(0)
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
    return () => timers.forEach(window.clearTimeout)
  }, [run, reduce])
  return step
}

function useTyped(text: string, start: boolean, speed = 55) {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!start) {
      setN(0)
      return
    }
    const id = window.setInterval(() => setN((v) => (v >= text.length ? v : v + 1)), speed)
    return () => window.clearInterval(id)
  }, [start, text, speed])
  return text.slice(0, n)
}

function ProductStage({ run }: { run: boolean }) {
  const step = useSteps(run)
  const url = useTyped(URL_TEXT, step >= 2)

  return (
    <div className="relative mx-auto aspect-[10/9] w-full max-w-[520px] [perspective:1400px]">
      <motion.div
        aria-hidden
        className="absolute inset-[8%] rounded-full bg-[radial-gradient(circle,rgba(240,68,32,0.18),transparent_65%)] blur-2xl"
        animate={run ? { scale: [0.9, 1.05, 0.95], opacity: [0.6, 1, 0.8] } : { opacity: 0 }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
      />

      {/* Website card */}
      <motion.div
        className="absolute left-0 top-[4%] w-[78%] overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-[0_40px_80px_-40px_rgba(16,19,27,0.55)]"
        initial={false}
        animate={step >= 1 ? { opacity: 1, y: 0, rotateX: 0, rotateY: -6 } : { opacity: 0, y: 40, rotateX: 18, rotateY: -6 }}
        transition={{ duration: 0.9, ease: EASE }}
        style={{ transformStyle: "preserve-3d" }}
      >
        <div className="flex items-center gap-1.5 border-b border-ink/8 bg-[#faf8f3] px-3 py-2.5">
          <span className="size-2 rounded-full bg-[#ff5f57]/70" />
          <span className="size-2 rounded-full bg-[#febc2e]/70" />
          <span className="size-2 rounded-full bg-[#28c840]/70" />
          <span className="ml-2 flex h-5 min-w-[9rem] items-center rounded-full bg-ink/[0.05] px-2.5 text-[10px] text-muted">
            {url}
            {step >= 2 && url.length < URL_TEXT.length ? <span className="ml-px h-2.5 w-px animate-pulse bg-muted" /> : null}
          </span>
        </div>
        <div className="space-y-3 p-5">
          <motion.p
            className="font-serif text-[1.7rem] leading-[1] tracking-[-0.03em] text-ink"
            initial={false}
            animate={step >= 3 ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
            transition={{ duration: 0.6, ease: EASE }}
          >
            Asha Kiran <span className="italic text-[#F04420]">Trust</span>
          </motion.p>
          <motion.div
            className="flex items-center gap-2"
            initial={false}
            animate={step >= 4 ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.5, ease: EASE }}
          >
            <span className="relative rounded-full bg-ink px-3.5 py-1.5 text-[11px] font-medium text-paper">
              Enquire now
              {step >= 6 ? (
                <motion.span
                  className="absolute inset-0 rounded-full border-2 border-[#F04420]"
                  initial={{ opacity: 1, scale: 1 }}
                  animate={{ opacity: 0, scale: 1.6 }}
                  transition={{ duration: 0.8 }}
                />
              ) : null}
            </span>
            <span className="rounded-full border border-ink/15 px-3 py-1.5 text-[11px] text-ink-soft">Donate</span>
          </motion.div>
          <div className="grid grid-cols-3 gap-2 pt-1">
            {[0, 1, 2].map((i) => (
              <motion.span
                key={i}
                className="h-14 rounded-lg bg-[linear-gradient(160deg,#efe6da,#f6efe6)]"
                initial={false}
                animate={step >= 5 ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
                transition={{ duration: 0.5, delay: i * 0.08, ease: EASE }}
              />
            ))}
          </div>
        </div>
      </motion.div>

      {/* Flying lead packet */}
      {step >= 6 && step < 8 ? (
        <motion.span
          aria-hidden
          className="absolute z-20 size-2.5 rounded-full bg-[#F04420] shadow-[0_0_14px_4px_rgba(240,68,32,0.5)]"
          initial={{ left: "22%", top: "34%", opacity: 0 }}
          animate={{ left: ["22%", "48%", "60%"], top: ["34%", "40%", "58%"], opacity: [0, 1, 0] }}
          transition={{ duration: 0.9, ease: "easeInOut" }}
        />
      ) : null}

      {/* Agent card */}
      <motion.div
        className="absolute bottom-0 right-0 z-10 w-[70%] rounded-2xl bg-[#10131b] p-4 text-paper shadow-[0_40px_80px_-30px_rgba(16,19,27,0.8)] ring-1 ring-white/10"
        initial={false}
        animate={step >= 7 ? { opacity: 1, x: 0, rotate: 0 } : { opacity: 0, x: 60, rotate: 4 }}
        transition={{ duration: 0.8, ease: EASE }}
      >
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-paper/50">
            <Sparkles className="size-3 text-[#F04420]" /> AI Sales Agent
          </span>
          <span className="flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-paper/70">
            <MessageCircle className="size-3" /> New lead
          </span>
        </div>
        <p className="mt-2.5 text-sm font-medium">Meera Nair · Asha Kiran Trust</p>
        <motion.p
          className="mt-1.5 text-[12px] leading-snug text-paper/65"
          initial={false}
          animate={step >= 7 ? { clipPath: "inset(0 0% 0 0)" } : { clipPath: "inset(0 100% 0 0)" }}
          transition={{ duration: 1.1, delay: 0.3, ease: "linear" }}
        >
          {DRAFT}
        </motion.p>
        <div className="mt-3 flex items-center gap-2">
          <motion.span
            className={cn(
              "flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold transition-colors duration-300",
              step >= 9 ? "bg-[#2f9e6b] text-white" : "bg-paper text-ink",
            )}
            animate={step === 8 ? { scale: [1, 0.86, 1] } : { scale: 1 }}
            transition={{ duration: 0.35 }}
          >
            {step >= 9 ? <Check className="size-3" /> : null}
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
        animate={step >= 5 ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 10, scale: 0.9 }}
        transition={{ duration: 0.5, ease: EASE }}
      >
        <span className="size-1.5 rounded-full bg-[#2f9e6b]" /> Preview ready in 24h
      </motion.div>
      <motion.div
        className="absolute right-[6%] top-0 z-20 flex items-center gap-2 rounded-full bg-[#F04420] px-3 py-1.5 text-[11px] font-semibold text-white shadow-[0_14px_30px_-14px_rgba(240,68,32,0.8)]"
        initial={false}
        animate={step >= 9 ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: -8, scale: 0.9 }}
        transition={{ duration: 0.5, ease: EASE }}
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

const LINE_1 = ["A", "website", "by", "tomorrow."]
const LINE_2 = ["Sales", "that", "never", "sleep."]

/** First hero slide: what Zebriyo sells, shown — not just told. Replays every time it comes on screen. */
export function HeroProducts({ run, previewHref }: { run: boolean; previewHref: string }) {
  const reduce = useReducedMotion()
  const [cycle, setCycle] = useState(0)

  useEffect(() => {
    if (run) setCycle((c) => c + 1)
  }, [run])

  const word = (w: string, i: number, accent = false) => (
    <span key={`${w}-${i}`} className="mr-[0.22em] inline-block overflow-hidden pb-[0.08em] align-top">
      <motion.span
        className={cn("inline-block", accent && "italic text-[#F04420]")}
        initial={reduce ? false : { y: "110%" }}
        animate={{ y: 0 }}
        transition={{ duration: 0.85, delay: 0.15 + i * 0.07, ease: EASE }}
      >
        {w}
      </motion.span>
    </span>
  )

  return (
    <div className="absolute inset-x-0 top-0 bottom-[6.75rem] flex items-center">
      <div className="wrap grid w-full items-center gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-10">
        <div key={cycle}>
          <motion.div
            className="flex flex-wrap items-center gap-2"
            initial={reduce ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: EASE }}
          >
            <span className="flex items-center gap-1.5 rounded-full border border-ink/12 bg-white/70 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.14em] text-ink-soft">
              <span className="size-1.5 rounded-full bg-[#F04420]" /> Websites
            </span>
            <span className="text-ink/30">+</span>
            <span className="flex items-center gap-1.5 rounded-full bg-ink px-3 py-1 text-[11px] font-medium uppercase tracking-[0.14em] text-paper">
              <Sparkles className="size-3 text-[#F04420]" /> AI Sales Agent
            </span>
          </motion.div>

          <h1 className="mt-5 font-serif text-[clamp(2.4rem,5.4vw,4.6rem)] leading-[0.95] tracking-[-0.035em] text-ink">
            <span className="block">{LINE_1.map((w, i) => word(w, i))}</span>
            <span className="block">{LINE_2.map((w, i) => word(w, i + LINE_1.length, i >= 2))}</span>
          </h1>

          <motion.p
            className="mt-5 max-w-[40ch] text-base leading-relaxed text-ink-soft sm:text-lg"
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.75, ease: EASE }}
          >
            We build your site in 24 hours. Our AI agent replies to every lead and drafts the follow-up — you just
            tap approve.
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
