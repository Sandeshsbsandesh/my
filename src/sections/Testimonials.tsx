import { motion, useReducedMotion } from "framer-motion"
import { ArrowUpRight } from "lucide-react"
import { EASE, Reveal } from "../components/motion"
import { SectionHead } from "../components/SectionHead"
import { cn } from "../lib/cn"
import { publicUrl } from "../lib/publicUrl"

const ITEMS = [
  {
    id: "shobhaamma",
    href: "https://shobhaamma.com/",
    logo: "clients/shobhaamma-mark.png",
    logoAlt: "Shobhaamma Charitable Foundation",
    tagline: "From zero online presence to live in 10 days",
    quote:
      "Zero online presence to live site in 10 days — prototype in 24 hours, payments and GoodKarma connected. Donation flow is simplified.",
    name: "Kamlesh Thakur",
    role: "Secretary, Shobhaamma Charitable Foundation",
    initials: "KT",
    accent: true,
  },
  {
    id: "pretty-glitzz",
    quote:
      "We were posting randomly and getting nothing back. Zebriyo planned our reels and Instagram content and set up lead capture. Enquiries come in every week without us chasing.",
    name: "pretty_glitzz collections",
    role: "Instagram-led business",
    initials: "PG",
  },
  {
    id: "sales-agent",
    quote:
      "We used to forget half our follow-ups. The AI sales agent sends WhatsApp and email on schedule and only pings us when someone replies. We stopped losing leads.",
    name: "Urbanease",
    role: "Services company",
    initials: "UE",
  },
] as const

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

function TestimonialCard({
  item,
  index,
}: {
  item: (typeof ITEMS)[number]
  index: number
}) {
  const reduce = useReducedMotion()
  const accent = "accent" in item && item.accent
  const href = "href" in item ? item.href : undefined
  const logo = "logo" in item ? item.logo : undefined
  const logoAlt = "logoAlt" in item ? item.logoAlt : undefined
  const tagline = "tagline" in item ? item.tagline : undefined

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
        {tagline ? (
          <p className="pr-6 font-serif text-[1.02rem] font-medium leading-[1.2] tracking-[-0.02em] text-ink">
            {tagline}
          </p>
        ) : (
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Client note</p>
        )}

        <blockquote
          className={cn(
            "relative mt-3 font-serif text-[0.92rem] leading-[1.5] text-ink-soft",
            tagline && "mt-2.5",
          )}
        >
          “{item.quote}”
        </blockquote>

        <div className="mt-auto flex items-center gap-3 border-t border-line/80 pt-4">
          <Avatar initials={item.initials} logo={logo} logoAlt={logoAlt} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold text-ink">{item.name}</p>
            <p className="truncate text-[11px] text-ink-soft">{item.role}</p>
          </div>
          {href ? (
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

  if (href) {
    return (
      <motion.a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Open shobhaamma.com — ${item.name}`}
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

/** Compact homepage testimonials — three animated quotes in one row. */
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
          />
        </Reveal>

        <div className="relative mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 md:gap-4">
          {ITEMS.map((item, index) => (
            <TestimonialCard key={item.id} item={item} index={index} />
          ))}
        </div>
      </div>
    </section>
  )
}
