import { useEffect, useRef, useState } from "react"
import { AnimatePresence, motion, useInView, useReducedMotion } from "framer-motion"
import {
  ArrowRight,
  ArrowUp,
  CalendarDays,
  Check,
  Globe,
  MessageCircle,
  Radio,
  Sparkles,
  Users,
} from "lucide-react"
import { Button } from "../components/Button"
import { EASE, Reveal } from "../components/motion"
import { SectionLabel } from "../components/SectionLabel"
import { cn } from "../lib/cn"

type Visual =
  | { kind: "flow"; steps: string[] }
  | { kind: "channels"; items: Array<{ icon: typeof Globe; label: string; value: string }> }
  | { kind: "approve"; name: string; org: string; text: string }
  | { kind: "calendar"; items: Array<{ day: string; month: string; label: string }> }
  | { kind: "stats"; items: Array<{ value: string; label: string }> }

type Exchange = { q: string; a: string; visual: Visual }

const SCRIPT: Exchange[] = [
  {
    q: "How do I get more sales?",
    a: "Start with the leads you already have. I organise them, score who is warm, and start a follow-up sequence today.",
    visual: { kind: "flow", steps: ["Import leads", "Score", "Day 0 email", "Nudge Day 3"] },
  },
  {
    q: "Where will new leads come from?",
    a: "Your website form, Meta Lead Ads, and WhatsApp all land in one pipeline — with the source tagged on every lead.",
    visual: {
      kind: "channels",
      items: [
        { icon: Globe, label: "Website form", value: "+4 today" },
        { icon: Radio, label: "Meta Lead Ads", value: "+3 synced" },
        { icon: MessageCircle, label: "WhatsApp", value: "Opt-in only" },
      ],
    },
  },
  {
    q: "Will it message people without me?",
    a: "No. Every draft waits for you. Approve, edit, or skip — then I send it and log it.",
    visual: {
      kind: "approve",
      name: "Meera Nair",
      org: "Asha Kiran Trust",
      text: "Hello Meera, following up on the school-fees proposal — would a short call this week help?",
    },
  },
  {
    q: "What about festivals and occasions?",
    a: "The calendar fills Indian festivals and outreach days on its own. I draft greetings a few days ahead.",
    visual: {
      kind: "calendar",
      items: [
        { day: "14", month: "Jan", label: "Makar Sankranti" },
        { day: "26", month: "Jan", label: "Republic Day" },
        { day: "08", month: "Mar", label: "Women's Day" },
      ],
    },
  },
  {
    q: "Show me what that adds up to.",
    a: "One desk for every lead, reply, and meeting — so nothing goes quiet.",
    visual: {
      kind: "stats",
      items: [
        { value: "38%", label: "Reply rate" },
        { value: "12", label: "Meetings booked" },
        { value: "0", label: "Leads forgotten" },
      ],
    },
  },
]

const TYPE_MS = 36
const SEND_PAUSE_MS = 450
const THINK_MS = 1000
const HOLD_MS = 3600

type Phase = "typing" | "thinking" | "answer"

function FlowVisual({ steps, animate }: { steps: string[]; animate: boolean }) {
  return (
    <div className="mt-3 flex flex-wrap items-center gap-1.5">
      {steps.map((step, index) => (
        <motion.div
          key={step}
          className="flex items-center gap-1.5"
          initial={animate ? { opacity: 0, y: 8 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: EASE, delay: animate ? 0.15 + index * 0.22 : 0 }}
        >
          <span className="inline-flex items-center gap-1.5 rounded-full border border-paper/15 bg-paper/[0.06] px-2.5 py-1 text-[11px] text-paper/85">
            <Check className="size-3 text-accent" aria-hidden="true" />
            {step}
          </span>
          {index < steps.length - 1 ? <ArrowRight className="size-3 text-paper/30" aria-hidden="true" /> : null}
        </motion.div>
      ))}
    </div>
  )
}

function ChannelsVisual({
  items,
  animate,
}: {
  items: Array<{ icon: typeof Globe; label: string; value: string }>
  animate: boolean
}) {
  return (
    <div className="mt-3 space-y-1.5">
      {items.map((item, index) => {
        const Icon = item.icon
        return (
          <motion.div
            key={item.label}
            initial={animate ? { opacity: 0, x: -10 } : false}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.35, ease: EASE, delay: animate ? 0.15 + index * 0.2 : 0 }}
            className="flex items-center justify-between gap-3 rounded-lg border border-paper/10 bg-paper/[0.04] px-2.5 py-1.5"
          >
            <span className="flex items-center gap-2 text-[12px] text-paper/85">
              <Icon className="size-3.5 text-paper/55" aria-hidden="true" />
              {item.label}
            </span>
            <span className="text-[11px] font-medium text-accent">{item.value}</span>
          </motion.div>
        )
      })}
      <motion.div
        initial={animate ? { opacity: 0 } : false}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.35, delay: animate ? 0.8 : 0 }}
        className="flex items-center gap-2 pt-0.5 text-[11px] text-paper/50"
      >
        <Users className="size-3.5" aria-hidden="true" />
        All in one pipeline
      </motion.div>
    </div>
  )
}

function ApproveVisual({
  name,
  org,
  text,
  animate,
}: {
  name: string
  org: string
  text: string
  animate: boolean
}) {
  const [approved, setApproved] = useState(!animate)

  useEffect(() => {
    if (!animate) return
    setApproved(false)
    const timer = window.setTimeout(() => setApproved(true), 1500)
    return () => window.clearTimeout(timer)
  }, [animate])

  return (
    <motion.div
      initial={animate ? { opacity: 0, y: 8 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: EASE, delay: animate ? 0.15 : 0 }}
      className="mt-3 rounded-xl border border-paper/12 bg-paper/[0.05] p-3"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-paper/45">Draft to approve</p>
        <AnimatePresence mode="wait" initial={false}>
          {approved ? (
            <motion.span
              key="sent"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="inline-flex items-center gap-1 rounded-full bg-[#2f9e6a]/20 px-2 py-0.5 text-[10px] font-medium text-[#7fd8aa]"
            >
              <Check className="size-3" aria-hidden="true" />
              Approved · sent
            </motion.span>
          ) : (
            <motion.span key="wait" className="text-[10px] text-paper/45">
              Waiting for you
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      <p className="mt-1.5 text-[12px] font-medium text-paper">
        {name} · {org}
      </p>
      <p className="mt-1 text-[11.5px] leading-snug text-paper/60">{text}</p>
      <div className="mt-2.5 flex gap-1.5">
        <motion.span
          animate={approved ? { scale: [1, 0.92, 1] } : { scale: 1 }}
          transition={{ duration: 0.3 }}
          className={cn(
            "inline-flex rounded-full px-2.5 py-1 text-[10.5px] font-semibold transition-colors",
            approved ? "bg-[#2f9e6a] text-white" : "bg-paper text-ink",
          )}
        >
          Approve
        </motion.span>
        <span className="inline-flex rounded-full border border-paper/25 px-2.5 py-1 text-[10.5px] text-paper/80">
          Edit
        </span>
      </div>
    </motion.div>
  )
}

function CalendarVisual({
  items,
  animate,
}: {
  items: Array<{ day: string; month: string; label: string }>
  animate: boolean
}) {
  return (
    <div className="mt-3 grid grid-cols-3 gap-1.5">
      {items.map((item, index) => (
        <motion.div
          key={item.label}
          initial={animate ? { opacity: 0, y: 10 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: EASE, delay: animate ? 0.15 + index * 0.2 : 0 }}
          className="rounded-lg border border-paper/10 bg-paper/[0.04] px-2 py-2"
        >
          <div className="flex items-baseline gap-1">
            <span className="font-serif text-xl leading-none text-paper">{item.day}</span>
            <span className="text-[10px] uppercase tracking-wide text-paper/45">{item.month}</span>
          </div>
          <p className="mt-1 truncate text-[11px] text-paper/80">{item.label}</p>
          <p className="mt-1 inline-flex items-center gap-1 text-[10px] text-accent">
            <CalendarDays className="size-3" aria-hidden="true" />
            Draft ready
          </p>
        </motion.div>
      ))}
    </div>
  )
}

function StatsVisual({ items, animate }: { items: Array<{ value: string; label: string }>; animate: boolean }) {
  return (
    <div className="mt-3">
      <div className="grid grid-cols-3 gap-1.5">
        {items.map((item, index) => (
          <motion.div
            key={item.label}
            initial={animate ? { opacity: 0, scale: 0.94 } : false}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4, ease: EASE, delay: animate ? 0.15 + index * 0.2 : 0 }}
            className="rounded-lg border border-paper/10 bg-paper/[0.04] px-2 py-2.5 text-center"
          >
            <p className="font-serif text-[1.5rem] leading-none text-paper">{item.value}</p>
            <p className="mt-1 text-[10.5px] text-paper/55">{item.label}</p>
          </motion.div>
        ))}
      </div>
      <p className="mt-1.5 text-[10px] text-paper/35">Sample numbers for illustration.</p>
    </div>
  )
}

function VisualBlock({ visual, animate }: { visual: Visual; animate: boolean }) {
  if (visual.kind === "flow") return <FlowVisual steps={visual.steps} animate={animate} />
  if (visual.kind === "channels") return <ChannelsVisual items={visual.items} animate={animate} />
  if (visual.kind === "approve") return <ApproveVisual {...visual} animate={animate} />
  if (visual.kind === "calendar") return <CalendarVisual items={visual.items} animate={animate} />
  return <StatsVisual items={visual.items} animate={animate} />
}

function UserBubble({ text }: { text: string }) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: EASE }}
      className="flex justify-end"
    >
      <p className="max-w-[80%] rounded-2xl rounded-br-md bg-paper px-3.5 py-2 text-[13px] font-medium text-ink">
        {text}
      </p>
    </motion.div>
  )
}

function AgentBubble({ exchange, animate }: { exchange: Exchange; animate: boolean }) {
  return (
    <motion.div
      layout
      initial={animate ? { opacity: 0, y: 10 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: EASE }}
      className="flex gap-2.5"
    >
      <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg bg-accent text-white">
        <Sparkles className="size-3.5" aria-hidden="true" />
      </span>
      <div className="min-w-0 max-w-[88%] rounded-2xl rounded-tl-md bg-paper/[0.06] px-3.5 py-2.5">
        <p className="text-[13px] leading-snug text-paper/90">{exchange.a}</p>
        <VisualBlock visual={exchange.visual} animate={animate} />
      </div>
    </motion.div>
  )
}

function Thinking() {
  return (
    <motion.div
      layout
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex items-center gap-2.5"
    >
      <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-accent text-white">
        <Sparkles className="size-3.5" aria-hidden="true" />
      </span>
      <span className="flex gap-1 rounded-2xl rounded-tl-md bg-paper/[0.06] px-3.5 py-3">
        {[0, 1, 2].map((dot) => (
          <motion.span
            key={dot}
            className="size-1.5 rounded-full bg-paper/60"
            animate={{ opacity: [0.25, 1, 0.25] }}
            transition={{ duration: 0.9, repeat: Infinity, delay: dot * 0.15 }}
          />
        ))}
      </span>
    </motion.div>
  )
}

export function AgentShowcase() {
  const reduce = useReducedMotion()
  const sectionRef = useRef<HTMLElement>(null)
  const inView = useInView(sectionRef, { amount: 0.35 })
  const [step, setStep] = useState(0)
  const [phase, setPhase] = useState<Phase>("typing")
  const [typed, setTyped] = useState(0)

  useEffect(() => {
    if (!reduce) return
    setStep(SCRIPT.length - 1)
    setPhase("answer")
  }, [reduce])

  useEffect(() => {
    if (reduce || !inView) return
    const current = SCRIPT[step]
    let timer: number
    if (phase === "typing") {
      timer =
        typed < current.q.length
          ? window.setTimeout(() => setTyped((value) => value + 1), TYPE_MS)
          : window.setTimeout(() => setPhase("thinking"), SEND_PAUSE_MS)
    } else if (phase === "thinking") {
      timer = window.setTimeout(() => setPhase("answer"), THINK_MS)
    } else {
      timer = window.setTimeout(() => {
        setStep((value) => (value + 1) % SCRIPT.length)
        setTyped(0)
        setPhase("typing")
      }, HOLD_MS)
    }
    return () => window.clearTimeout(timer)
  }, [inView, phase, reduce, step, typed])

  function jumpTo(index: number) {
    setStep(index)
    setTyped(0)
    setPhase(reduce ? "answer" : "typing")
  }

  const current = SCRIPT[step]
  const draft = phase === "typing" ? current.q.slice(0, typed) : ""
  const ready = phase === "typing" && typed >= current.q.length

  return (
    <section
      ref={sectionRef}
      id="agent"
      className="relative scroll-mt-24 overflow-hidden bg-night text-paper"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_85%_10%,rgba(226,61,18,0.22),transparent_45%),radial-gradient(ellipse_at_10%_90%,rgba(226,61,18,0.08),transparent_40%)]"
      />

      <div className="wrap relative grid items-center gap-10 py-14 sm:py-16 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-14">
        <div>
          <Reveal>
            <SectionLabel tone="paper">AI Sales Agent</SectionLabel>
            <h2 className="mt-3 font-serif text-[clamp(2rem,4.6vw,3.3rem)] leading-[0.95] tracking-[-0.035em]">
              Ask how to get sales.
              <span className="block italic text-accent">Watch it happen.</span>
            </h2>
            <p className="mt-4 max-w-[40ch] text-sm leading-relaxed text-paper/65 sm:text-base">
              A sales desk you talk to. It finds leads, drafts follow-ups, waits for your approval, and keeps every
              channel moving.
            </p>
          </Reveal>

          <ol className="mt-7 space-y-1">
            {SCRIPT.map((item, index) => {
              const on = index === step
              const done = index < step || (on && phase === "answer")
              return (
                <li key={item.q}>
                  <button
                    type="button"
                    onClick={() => jumpTo(index)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left text-sm transition-colors",
                      on ? "bg-paper/[0.07] text-paper" : "text-paper/50 hover:text-paper/80",
                    )}
                  >
                    <span
                      className={cn(
                        "grid size-5 shrink-0 place-items-center rounded-full text-[10px] font-medium",
                        done ? "bg-accent text-white" : on ? "border border-accent text-accent" : "border border-paper/20",
                      )}
                    >
                      {done ? <Check className="size-3" aria-hidden="true" /> : index + 1}
                    </span>
                    {item.q}
                  </button>
                </li>
              )
            })}
          </ol>

          <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
            <Button href="/ai-sales-agent" variant="light" jelly className="w-full sm:w-auto">
              See AI Sales Agent
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
            <Button href="/crm" variant="night" pill className="w-full sm:w-auto">
              Open the live desk
            </Button>
          </div>
        </div>

        <Reveal delay={0.08}>
          <div className="overflow-hidden rounded-[1.4rem] border border-paper/10 bg-[#171a22] shadow-[0_40px_80px_-40px_rgba(0,0,0,0.8)]">
            <div className="flex items-center justify-between gap-3 border-b border-paper/10 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <span className="grid size-8 place-items-center rounded-xl bg-accent text-white">
                  <Sparkles className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[13px] font-semibold tracking-tight">Zebriyo Sales Agent</p>
                  <p className="flex items-center gap-1.5 text-[10.5px] text-paper/45">
                    <span className="size-1.5 rounded-full bg-[#4ade80]" aria-hidden="true" />
                    Online · working 24/7
                  </p>
                </div>
              </div>
              <span className="hidden rounded-full border border-paper/15 px-2 py-0.5 text-[10px] text-paper/50 sm:inline">
                {step + 1} / {SCRIPT.length}
              </span>
            </div>

            <div
              className="flex h-[25rem] flex-col justify-end gap-3 overflow-hidden px-4 py-4 [mask-image:linear-gradient(to_bottom,transparent,black_16%)] sm:h-[27rem] sm:px-5"
              aria-live="polite"
            >
              {SCRIPT.slice(0, step).map((item) => (
                <div key={item.q} className="space-y-3">
                  <UserBubble text={item.q} />
                  <AgentBubble exchange={item} animate={false} />
                </div>
              ))}
              {phase !== "typing" ? <UserBubble key={`q-${step}`} text={current.q} /> : null}
              <AnimatePresence mode="popLayout">
                {phase === "thinking" ? <Thinking key={`t-${step}`} /> : null}
              </AnimatePresence>
              {phase === "answer" ? <AgentBubble key={`a-${step}`} exchange={current} animate={!reduce} /> : null}
            </div>

            <div className="border-t border-paper/10 p-3">
              <div className="flex items-center gap-2 rounded-full border border-paper/12 bg-paper/[0.04] py-1.5 pl-4 pr-1.5">
                <p className="min-w-0 flex-1 truncate text-[13px]">
                  {draft ? (
                    <span className="text-paper">{draft}</span>
                  ) : (
                    <span className="text-paper/35">Ask the agent anything about your sales…</span>
                  )}
                  {phase === "typing" && !reduce ? (
                    <motion.span
                      aria-hidden
                      className="ml-0.5 inline-block h-3.5 w-px translate-y-0.5 bg-paper"
                      animate={{ opacity: [1, 0, 1] }}
                      transition={{ duration: 0.9, repeat: Infinity }}
                    />
                  ) : null}
                </p>
                <motion.span
                  animate={ready ? { scale: [1, 1.12, 1] } : { scale: 1 }}
                  transition={{ duration: 0.4 }}
                  className={cn(
                    "grid size-8 shrink-0 place-items-center rounded-full transition-colors",
                    draft ? "bg-accent text-white" : "bg-paper/10 text-paper/40",
                  )}
                  aria-hidden
                >
                  <ArrowUp className="size-4" />
                </motion.span>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
