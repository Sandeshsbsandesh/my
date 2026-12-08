import { motion, useReducedMotion } from "framer-motion"
import { ArrowRight } from "lucide-react"
import { Button } from "../components/Button"
import { Reveal } from "../components/motion"

const EASE = [0.22, 1, 0.36, 1] as const

function StoryCollage() {
  const reduce = useReducedMotion()

  return (
    <div className="relative mx-auto w-full max-w-[28rem] lg:max-w-none">
      <motion.div
        aria-hidden="true"
        initial={reduce ? false : { opacity: 0, y: 28, scale: 0.96 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={{ once: true, margin: "0px 0px -10% 0px" }}
        transition={{ duration: 0.7, ease: EASE }}
        className="overflow-hidden rounded-[1.35rem] border border-ink/10 bg-white shadow-[0_28px_60px_-36px_rgba(20,22,28,0.55)]"
      >
        <div className="flex items-center gap-1.5 border-b border-ink/8 px-3.5 py-2.5">
          <span className="size-2 rounded-full bg-ink/15" />
          <span className="size-2 rounded-full bg-ink/15" />
          <span className="size-2 rounded-full bg-ink/15" />
          <span className="ml-2 text-[10px] tracking-wide text-muted">yourbusiness.in</span>
        </div>
        <div className="space-y-4 px-5 py-5 sm:px-6 sm:py-6">
          <p className="font-serif text-[1.55rem] leading-[0.95] tracking-[-0.03em] text-ink sm:text-[1.85rem]">
            Your business,
            <span className="block italic">online.</span>
          </p>
          <span className="inline-flex rounded-full bg-ink px-3.5 py-1.5 text-[11px] font-medium text-paper">
            Book now
          </span>
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <div className="h-16 rounded-xl bg-[#efe6dc] sm:h-[4.5rem]" />
            <div className="h-16 rounded-xl bg-[#e7ddd2] sm:h-[4.5rem]" />
          </div>
        </div>
      </motion.div>

      <motion.div
        initial={reduce ? false : { opacity: 0, y: 36, x: 18 }}
        whileInView={{ opacity: 1, y: 0, x: 0 }}
        viewport={{ once: true, margin: "0px 0px -10% 0px" }}
        transition={{ duration: 0.65, ease: EASE, delay: 0.18 }}
        className="absolute -bottom-2 right-0 z-10 w-[min(100%,17.5rem)] rounded-2xl bg-night p-3.5 text-paper shadow-[0_24px_48px_-28px_rgba(8,10,16,0.85)] sm:-bottom-4 sm:right-[-0.5rem] sm:w-[18.5rem] sm:p-4"
      >
        <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-paper/45">Draft to approve</p>
        <p className="mt-1.5 text-sm font-medium tracking-tight">Meera Nair · Asha Kiran Trust</p>
        <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-paper/55">
          Following up on the school-fees proposal — soft nudge for this week…
        </p>
        <div className="mt-3 flex gap-2">
          <span className="inline-flex rounded-full bg-paper px-2.5 py-1 text-[10px] font-semibold text-ink">
            Approve
          </span>
          <span className="inline-flex rounded-full border border-paper/30 px-2.5 py-1 text-[10px] font-medium text-paper">
            Edit
          </span>
        </div>
      </motion.div>

      <motion.div
        initial={reduce ? false : { opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "0px 0px -10% 0px" }}
        transition={{ duration: 0.5, ease: EASE, delay: 0.3 }}
        className="absolute -left-1 bottom-[4.5rem] z-20 rounded-full border border-ink/10 bg-paper px-3 py-1.5 text-[10px] font-medium text-ink shadow-[0_10px_24px_-16px_rgba(20,22,28,0.55)] sm:bottom-[5.25rem] sm:left-2 sm:text-[11px]"
      >
        Preview in 24 hours
      </motion.div>
    </div>
  )
}

/** Split product story that sits after the rotating hero. */
export function ProductStory() {
  return (
    <section id="story" className="relative scroll-mt-24 overflow-hidden border-b border-line bg-foam">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_12%_0%,rgba(226,61,18,0.1),transparent_48%),radial-gradient(ellipse_at_90%_18%,rgba(20,22,28,0.04),transparent_42%)]"
      />

      <div className="wrap relative grid items-center gap-12 py-16 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-16 lg:py-20">
        <div className="max-w-xl">
          <Reveal>
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted">
              Digital products and technology
            </p>
            <h2 className="mt-5 font-serif text-[clamp(2.15rem,5.2vw,3.65rem)] leading-[0.96] tracking-[-0.035em] text-ink">
              Websites that launch in days. Sales that follow up on their own.
            </h2>
            <p className="mt-5 max-w-[40ch] text-base leading-relaxed text-ink-soft sm:text-lg">
              Done-for-you websites with fixed scope and fixed price — plus an AI Sales Agent that nurtures leads while
              you stay in control.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button href="/start" jelly className="w-full sm:w-auto">
                Get a website preview
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
              <Button href="/ai-sales-agent" variant="secondary" pill className="w-full sm:w-auto">
                See the AI Sales Agent
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
            </div>
          </Reveal>
        </div>

        <div className="relative pb-10 pt-2 lg:pb-8 lg:pt-4">
          <StoryCollage />
        </div>
      </div>
    </section>
  )
}
