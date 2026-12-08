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
          titleClassName="whitespace-nowrap text-[clamp(1.45rem,3.5vw,3.25rem)]"
          title={
            <>
              Four steps. <span className="italic">No standing meetings.</span>
            </>
          }
          lede="Everything happens by form, link and message. We only call if you ask us to."
        />

        <ol
          ref={ref}
          className="relative mt-8 grid grid-cols-4 gap-2 sm:mt-10 sm:gap-4"
        >
          <span aria-hidden className="absolute left-0 right-0 top-4 hidden h-px bg-line sm:block sm:top-5" />
          <motion.span
            aria-hidden
            className="absolute left-0 right-0 top-4 hidden h-px origin-left bg-accent sm:block sm:top-5"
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
                <span className="relative z-10 grid size-8 place-items-center rounded-full border border-accent bg-paper-2 font-serif text-[11px] italic text-accent sm:size-10 sm:text-sm">
                  {step.index}
                </span>
                <div className="mt-3 h-[calc(100%-2.75rem)] border border-line bg-paper p-3 sm:mt-4 sm:rounded-2xl sm:p-4">
                  <Icon className="size-4 text-ink sm:size-5" strokeWidth={1.6} aria-hidden />
                  <h3 className="mt-2.5 font-serif text-[0.95rem] leading-tight tracking-[-0.01em] sm:mt-3 sm:text-lg">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 hidden text-[12px] leading-relaxed text-ink-soft sm:mt-2 sm:block sm:text-sm">
                    {step.text}
                  </p>
                  <p className="mt-1.5 line-clamp-3 text-[11px] leading-snug text-ink-soft sm:hidden">
                    {step.text}
                  </p>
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
