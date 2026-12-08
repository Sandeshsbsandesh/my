import { motion, useReducedMotion } from "framer-motion"
import { ArrowRight, ArrowUpRight } from "lucide-react"
import { Link } from "react-router-dom"
import { Button } from "../components/Button"
import { EASE, Reveal } from "../components/motion"
import { SectionHead } from "../components/SectionHead"
import { samplePreviews } from "../data/previews"
import { sectors } from "../data/seo"

const STATS = [
  { value: "24 hrs", label: "to your first preview" },
  { value: "₹9,999", label: "fixed price builds from" },
  { value: "₹1,999", label: "monthly care from" },
]

/** Website product: proof (samples) + who it's for. Keeps the #make anchor used by the nav. */
export function Websites() {
  const reduce = useReducedMotion()

  return (
    <section id="make" className="scroll-mt-20 bg-paper">
      <div className="wrap py-16 sm:py-20">
        <SectionHead
          kicker="Websites"
          title={
            <>
              Websites that look like <span className="italic text-accent">real businesses.</span>
            </>
          }
          lede="Done-for-you sites for shops, clinics, hotels, NGOs, creators and firms. You see a working preview before you pay for anything."
          aside={
            <dl className="grid grid-cols-3 gap-px overflow-hidden rounded-2xl border border-line bg-line">
              {STATS.map((s) => (
                <div key={s.label} className="bg-paper px-4 py-3">
                  <dt className="sr-only">{s.label}</dt>
                  <dd className="font-serif text-2xl leading-none tracking-[-0.02em] text-ink">{s.value}</dd>
                  <dd className="mt-1.5 text-[11px] leading-tight text-muted">{s.label}</dd>
                </div>
              ))}
            </dl>
          }
        />

        <ul id="previews" className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {samplePreviews.map((slide, index) => (
            <motion.li
              key={slide.id}
              initial={reduce ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.6, delay: (index % 3) * 0.08, ease: EASE }}
            >
              <Link
                to={`/work?preview=${slide.id}`}
                className="group block overflow-hidden rounded-2xl border border-line bg-white transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[0_24px_50px_-30px_rgba(20,22,28,0.45)]"
                aria-label={`Open the ${slide.label} sample`}
              >
                <div className="flex items-center gap-1.5 border-b border-line px-3 py-2">
                  <span className="size-2 rounded-full bg-ink/12" />
                  <span className="size-2 rounded-full bg-ink/12" />
                  <span className="size-2 rounded-full bg-ink/12" />
                  <span className="ml-2 truncate rounded-full bg-paper-2 px-2.5 py-0.5 text-[10px] text-muted">
                    {slide.url}
                  </span>
                </div>
                <div className="relative aspect-[16/10] overflow-hidden">
                  <div className="absolute left-0 top-0 h-[125%] w-[125%] origin-top-left scale-[0.8] transition-transform duration-500 group-hover:scale-[0.82]">
                    <slide.View />
                  </div>
                </div>
                <div className="flex items-center justify-between border-t border-line px-4 py-3">
                  <span className="text-sm font-medium text-ink">{slide.label}</span>
                  <ArrowUpRight className="size-4 text-muted transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink" />
                </div>
              </Link>
            </motion.li>
          ))}
        </ul>

        <Reveal delay={0.05}>
          <div id="sectors" className="mt-8 flex flex-col gap-4 rounded-2xl border border-line bg-paper-2/60 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-2">
              {sectors.map((s) =>
                "href" in s && s.href ? (
                  <Link
                    key={s.id}
                    to={s.href}
                    className="rounded-full border border-ink/15 bg-paper px-3 py-1.5 text-xs text-ink-soft transition-colors hover:border-ink hover:text-ink"
                  >
                    {s.title}
                  </Link>
                ) : (
                  <span key={s.id} className="rounded-full border border-ink/10 bg-paper px-3 py-1.5 text-xs text-ink-soft">
                    {s.title}
                  </span>
                ),
              )}
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Button href="/work" variant="secondary" pill>
                All samples
              </Button>
              <Button href="/start" jelly>
                Get my preview
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
