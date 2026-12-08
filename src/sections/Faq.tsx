import { useState } from "react"
import { ChevronDown } from "lucide-react"
import { Collapse } from "../components/motion"
import { SectionHead } from "../components/SectionHead"
import { faqs } from "../data/site"
import { cn } from "../lib/cn"

const TOP = [
  "What actually happens in the first 24 hours?",
  "How much does a website cost?",
  "How much is AI Sales Agent?",
  "Do we need to get on calls?",
  "What do you need from me?",
  "Can you add WhatsApp, payments, booking, or analytics?",
]

const ordered = [
  ...TOP.map((q) => faqs.find((f) => f.q === q)).filter((f): f is (typeof faqs)[number] => Boolean(f)),
  ...faqs.filter((f) => !TOP.includes(f.q)),
]

export function Faq() {
  const [open, setOpen] = useState<number | null>(0)
  const [all, setAll] = useState(false)
  const list = all ? ordered : ordered.slice(0, TOP.length)

  return (
    <section id="faq" className="scroll-mt-20 bg-paper-2">
      <div className="wrap grid gap-10 py-16 sm:py-20 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-14">
        <SectionHead
          kicker="FAQ"
          title="Before you send your details."
          lede="Pricing, the 24-hour preview, the AI Sales Agent, and what we need from you."
          className="lg:sticky lg:top-24 lg:self-start"
        />

        <div>
          <div className="overflow-hidden rounded-2xl border border-line bg-paper">
            {list.map((item, index) => {
              const isOpen = open === index
              const panelId = `faq-panel-${index}`
              const buttonId = `faq-button-${index}`
              return (
                <div key={item.q} className="border-b border-line last:border-b-0">
                  <h3>
                    <button
                      id={buttonId}
                      type="button"
                      className="flex w-full cursor-pointer items-center justify-between gap-6 px-5 py-4 text-left transition-colors hover:bg-paper-2/50"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpen(isOpen ? null : index)}
                    >
                      <span className="font-serif text-lg leading-snug sm:text-xl">{item.q}</span>
                      <span
                        className={cn(
                          "grid size-7 shrink-0 place-items-center rounded-full border border-line transition-[transform,background-color] duration-300",
                          isOpen && "rotate-180 bg-ink text-paper",
                        )}
                      >
                        <ChevronDown className="size-4" aria-hidden="true" />
                      </span>
                    </button>
                  </h3>
                  <Collapse open={isOpen} id={panelId} labelledBy={buttonId}>
                    <p className="max-w-2xl px-5 pb-5 text-sm leading-relaxed text-ink-soft sm:text-base">{item.a}</p>
                  </Collapse>
                </div>
              )
            })}
          </div>
          {ordered.length > TOP.length ? (
            <button
              type="button"
              onClick={() => setAll((v) => !v)}
              className="mt-4 cursor-pointer text-sm font-medium text-ink underline decoration-ink/25 underline-offset-4 hover:decoration-ink"
            >
              {all ? "Show fewer questions" : `Show all ${ordered.length} questions`}
            </button>
          ) : null}
        </div>
      </div>
    </section>
  )
}
