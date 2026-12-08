import { MaskHeading, Reveal } from "./motion"
import { SectionLabel } from "./SectionLabel"
import type { SeoFaq } from "../data/seoGrowth"

export function FaqSeoSection({
  label = "FAQ",
  title,
  faqs,
  tone = "paper",
}: {
  label?: string
  title: string
  faqs: SeoFaq[]
  tone?: "paper" | "foam"
}) {
  return (
    <section
      id="faq"
      className={
        tone === "foam"
          ? "scroll-mt-24 border-b border-line bg-foam"
          : "scroll-mt-24 border-b border-line bg-paper"
      }
    >
      <div className="wrap py-16 sm:py-20">
        <Reveal>
          <SectionLabel>{label}</SectionLabel>
          <MaskHeading className="mt-3 max-w-[18ch] font-serif text-[clamp(2rem,4.2vw,3rem)] leading-[0.96] tracking-[-0.03em]">
            {title}
          </MaskHeading>
        </Reveal>

        <div className="mt-10 space-y-0">
          {faqs.map((item, index) => (
            <Reveal key={item.q} delay={0.03 * index}>
              <details className="group border-t border-ink/12 py-5 open:pb-6">
                <summary className="cursor-pointer list-none pr-8 text-base font-medium tracking-tight text-ink marker:content-none [&::-webkit-details-marker]:hidden">
                  <span className="flex items-start justify-between gap-4">
                    <span>{item.q}</span>
                    <span
                      aria-hidden
                      className="mt-1 text-muted transition group-open:rotate-45"
                    >
                      +
                    </span>
                  </span>
                </summary>
                <p className="mt-3 max-w-3xl text-sm leading-relaxed text-ink-soft sm:text-base">{item.a}</p>
              </details>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}
