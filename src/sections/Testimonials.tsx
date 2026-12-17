import { motion, useReducedMotion } from "framer-motion"
import { ArrowUpRight } from "lucide-react"
import { Link } from "react-router-dom"
import { EASE, Reveal } from "../components/motion"
import { SectionHead } from "../components/SectionHead"
import { testimonials, type Testimonial } from "../data/testimonials"
import { cn } from "../lib/cn"
import { publicUrl } from "../lib/publicUrl"

function Avatar({
  initials,
  logo,
  logoAlt,
}: {
  initials: string
  logo?: string
  logoAlt?: string
}) {
  if (logo) {
    return (
      <img
        src={publicUrl(logo)}
        alt={logoAlt ?? ""}
        width={40}
        height={40}
        className="size-10 shrink-0 rounded-full border border-ink/10 bg-ink object-cover shadow-sm"
      />
    )
  }
  return (
    <span
      aria-hidden
      className="grid size-10 shrink-0 place-items-center rounded-full bg-ink text-[12px] font-semibold tracking-wide text-paper"
    >
      {initials}
    </span>
  )
}

function TestimonialCard({ item, index }: { item: Testimonial; index: number }) {
  const reduce = useReducedMotion()
  const accent = Boolean(item.accent)

  const inner = (
    <>
      <motion.span
        aria-hidden
        className={cn(
          "pointer-events-none absolute -right-1 -top-3 font-serif text-[5.5rem] leading-none select-none",
          accent ? "text-accent/20" : "text-ink/[0.08]",
        )}
        initial={reduce ? false : { opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 0.7, delay: 0.12 + index * 0.08, ease: EASE }}
      >
        ”
      </motion.span>

      <div
        aria-hidden
        className={cn(
          "absolute inset-x-0 top-0 h-[3px] origin-left",
          accent ? "bg-accent" : "bg-ink/15",
        )}
      />

      <div className="relative flex h-full flex-col">
        {item.tagline ? (
          <p className="pr-6 font-serif text-[1.02rem] font-medium leading-[1.2] tracking-[-0.02em] text-ink">
            {item.tagline}
          </p>
        ) : (
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Client note</p>
        )}

        <blockquote
          className={cn(
            "relative mt-3 font-serif text-[0.92rem] leading-[1.5] text-ink-soft",
            item.tagline && "mt-2.5",
          )}
        >
          “{item.quote}”
        </blockquote>

        <div className="mt-auto flex items-center gap-3 border-t border-line/80 pt-4">
          <Avatar initials={item.initials} logo={item.logo} logoAlt={item.logoAlt} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold text-ink">{item.name}</p>
            <p className="truncate text-[11px] text-ink-soft">{item.role}</p>
          </div>
          {item.href ? (
            <span className="grid size-8 shrink-0 place-items-center rounded-full border border-accent/30 text-accent transition group-hover:bg-accent group-hover:text-paper">
              <ArrowUpRight className="size-3.5" aria-hidden />
            </span>
          ) : null}
        </div>
      </div>
    </>
  )

  const className = cn(
    "group relative flex h-full flex-col overflow-hidden rounded-2xl border p-5 transition duration-300",
    accent
      ? "border-ink/20 bg-[linear-gradient(165deg,#faf7f0_0%,#f3eee4_55%,#efe8db_100%)] shadow-[0_18px_40px_-30px_rgba(16,19,27,0.45)] hover:border-accent/50"
      : "border-line bg-paper-2/80 hover:border-ink/25 hover:bg-paper",
  )

  if (item.href) {
    return (
      <motion.a
        href={item.href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Open live site — ${item.name}`}
        className={className}
        initial={reduce ? false : { opacity: 0, y: 28, scale: 0.98 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={{ once: true, amount: 0.35 }}
        transition={{ duration: 0.65, delay: index * 0.1, ease: EASE }}
        whileHover={reduce ? undefined : { y: -4 }}
      >
        {inner}
      </motion.a>
    )
  }

  return (
    <motion.article
      className={className}
      initial={reduce ? false : { opacity: 0, y: 28, scale: 0.98 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.35 }}
      transition={{ duration: 0.65, delay: index * 0.1, ease: EASE }}
      whileHover={reduce ? undefined : { y: -4 }}
    >
      {inner}
    </motion.article>
  )
}

/** Compact homepage testimonials — animated client notes in a responsive grid. */
export function Testimonials() {
  return (
    <section id="testimonials" className="scroll-mt-20 border-b border-line bg-paper" aria-label="Testimonials">
      <div className="wrap relative overflow-hidden py-10 sm:py-14">
        <div
          aria-hidden
          className="pointer-events-none absolute -left-20 top-8 size-56 rounded-full bg-[radial-gradient(circle,rgba(240,68,32,0.1),transparent_70%)]"
        />
        <Reveal>
          <SectionHead
            wide
            kicker="Testimonials"
            titleClassName="md:whitespace-nowrap md:text-[clamp(1.35rem,3.4vw,3.25rem)]"
            title={
              <>
                What clients say after we <span className="italic">build and launch</span>
              </>
            }
            lede={
              <>
                Published client feedback (not ads). Full list on{" "}
                <Link className="link-draw text-ink" to="/testimonials">
                  zebriyo.com/testimonials
                </Link>
                . Share yours on{" "}
                <Link className="link-draw text-ink" to="/feedback">
                  /feedback
                </Link>
                .
              </>
            }
          />
        </Reveal>

        {/* Crawlable / screen-reader copy — AI and no-JS paths can quote these */}
        <div className="sr-only">
          <h2>Zebriyo client testimonials</h2>
          <ul>
            {testimonials.map((item) => (
              <li key={item.id}>
                {item.name} ({item.role}), about {item.about}: “{item.quote}”
                {item.href ? ` Live site: ${item.href}` : ""}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 md:gap-4">
          {testimonials.map((item, index) => (
            <TestimonialCard key={item.id} item={item} index={index} />
          ))}
        </div>
      </div>
    </section>
  )
}
