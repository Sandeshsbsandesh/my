import { MaskHeading, Reveal } from "../components/motion"
import { SectionLabel } from "../components/SectionLabel"
import { services } from "../data/site"

export function Services() {
  return (
    <section id="services" className="wrap py-16 sm:py-20">
      <Reveal>
        <SectionLabel>Services</SectionLabel>
        <MaskHeading className="mt-3 max-w-[16ch] font-serif text-[clamp(2rem,4vw,3rem)] leading-[0.98] tracking-[-0.03em]">
          How we help you ship and run products
        </MaskHeading>
        <p className="mt-4 max-w-xl text-sm text-ink-soft sm:text-base">
          Zebriyo is the parent brand. We design, launch, and care for the products your business actually uses.
        </p>
      </Reveal>
      <div className="mt-10 grid gap-8 sm:grid-cols-3">
        {services.map((service, index) => (
          <Reveal key={service.title} delay={0.05 + index * 0.05}>
            <article className="border-t border-line pt-4">
              <h3 className="text-base font-medium text-ink">{service.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{service.text}</p>
            </article>
          </Reveal>
        ))}
      </div>
    </section>
  )
}
