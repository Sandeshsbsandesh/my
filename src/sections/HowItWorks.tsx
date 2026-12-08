import { useRef } from "react"
import { motion, useReducedMotion, useScroll, useSpring } from "framer-motion"
import { BarChart3, CalendarCheck, ClipboardPenLine, Clock3, CreditCard, Globe, MessageCircle, MessagesSquare, Plug } from "lucide-react"
import { EASE } from "../components/motion"
import { SectionHead } from "../components/SectionHead"
import { integrations, processSteps } from "../data/site"

const STEP_ICONS = [ClipboardPenLine, Clock3, MessagesSquare, Globe]

const TOOL_ICONS = {
  whatsapp: MessageCircle,
  payments: CreditCard,
  booking: CalendarCheck,
  analytics: BarChart3,
  api: Plug,
}

/** Four-step process + integrations in one block. Keeps the #process anchor. */
export function HowItWorks() {
  const reduce = useReducedMotion()
  const ref = useRef<HTMLOListElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 85%", "end 55%"] })
  const progress = useSpring(scrollYProgress, { stiffness: 90, damping: 24, mass: 0.4 })

  return (
    <section id="process" className="scroll-mt-20 bg-paper-2">
      <div className="wrap py-12 sm:py-16">
        <SectionHead
          wide
          kicker="How it works"
          titleClassName="md:whitespace-nowrap md:text-[clamp(1.45rem,3.5vw,3.25rem)]"
          title={
            <>
              Four steps. <span className="italic">No standing meetings.</span>
            </>
          }
          lede="Everything happens by form, link and message. We only call if you ask us to."
        />

        <ol
          ref={ref}
          className="relative mt-8 grid grid-cols-1 gap-3 sm:mt-10 sm:grid-cols-2 sm:gap-4 md:grid-cols-4"
        >
          <span aria-hidden className="absolute left-0 right-0 top-5 hidden h-px bg-line md:block" />
          <motion.span
            aria-hidden
            className="absolute left-0 right-0 top-5 hidden h-px origin-left bg-accent md:block"
            style={{ scaleX: reduce ? 1 : progress }}
          />
          {processSteps.map((step, index) => {
            const Icon = STEP_ICONS[index] ?? Globe
            return (
              <motion.li
                key={step.index}
                className="relative min-w-0"
                initial={reduce ? false : { opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.35 }}
                transition={{ duration: 0.55, delay: index * 0.08, ease: EASE }}
              >
                <span className="relative z-10 grid size-10 place-items-center rounded-full border border-accent bg-paper-2 font-serif text-sm italic text-accent">
                  {step.index}
                </span>
                <div className="mt-4 h-[calc(100%-3.5rem)] rounded-2xl border border-line bg-paper p-4">
                  <Icon className="size-5 text-ink" strokeWidth={1.6} aria-hidden />
                  <h3 className="mt-3 font-serif text-lg leading-tight tracking-[-0.01em]">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft">{step.text}</p>
                </div>
              </motion.li>
            )
          })}
        </ol>

        <div id="integrations" className="mt-8 flex flex-col gap-3 border-t border-line pt-5 sm:mt-10 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:pt-6">
          <p className="text-sm text-ink-soft">Connected to the tools you already use</p>
          <ul className="flex flex-wrap gap-2">
            {integrations.map((item) => {
              const Icon = TOOL_ICONS[item.id]
              return (
                <li
                  key={item.id}
                  title={item.text}
                  className="flex items-center gap-2 rounded-full border border-line bg-paper px-3 py-1.5 text-xs text-ink-soft"
                >
                  <Icon className="size-3.5" strokeWidth={1.7} aria-hidden />
                  {item.label}
                </li>
              )
            })}
          </ul>
        </div>
      </div>
    </section>
  )
}
