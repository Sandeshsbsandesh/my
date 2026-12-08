import { useState, type KeyboardEvent } from "react"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { EASE, Reveal } from "../components/motion"
import {
  digitalMarketingPricing,
  formatRupees,
  packagePricing,
  pricingGroups,
  salesAgentPricing,
  websitePricing,
  whatsappHref,
} from "../data/site"
import { cn } from "../lib/cn"

type ProductId = "websites" | "digital-marketing" | "ai-sales-agent" | "package"
type GroupId = (typeof pricingGroups)[number]["id"]
type Bill = "m" | "a"

const ANNUAL_FACTOR = 0.85

const productTabs: Array<{ id: ProductId; label: string; hint: string; monthly: boolean }> = [
  { id: "websites", label: websitePricing.label, hint: "Builds & care", monthly: false },
  { id: "digital-marketing", label: digitalMarketingPricing.label, hint: "Monthly retainer", monthly: true },
  { id: "ai-sales-agent", label: salesAgentPricing.label, hint: "Monthly desk", monthly: true },
  { id: "package", label: packagePricing.label, hint: "Site + DM + agent", monthly: true },
]

type PlanCard = {
  id: string
  name: string
  amount: number
  separateAmount?: number
  renewMonthly?: number
  priceLabel?: string
  tag?: string
  popular: boolean
  includes: readonly string[]
  parts?: ReadonlyArray<{ label: string; amount: number }>
}

function displayAmount(amount: number, bill: Bill, monthly: boolean) {
  if (!monthly || bill === "m") return amount
  return Math.round(amount * ANNUAL_FACTOR)
}

export function Pricing() {
  const reduce = useReducedMotion()
  const [product, setProduct] = useState<ProductId>("package")
  const [active, setActive] = useState<GroupId>("once")
  const [bill, setBill] = useState<Bill>("m")
  const group = pricingGroups.find((item) => item.id === active) ?? pricingGroups[0]
  const tab = productTabs.find((item) => item.id === product) ?? productTabs[0]
  const showBillToggle = tab.monthly && product !== "websites"

  const headline =
    product === "websites"
      ? websitePricing.headline
      : product === "digital-marketing"
        ? digitalMarketingPricing.headline
        : product === "ai-sales-agent"
          ? salesAgentPricing.headline
          : packagePricing.headline
  const lede =
    product === "websites"
      ? websitePricing.lede
      : product === "digital-marketing"
        ? digitalMarketingPricing.lede
        : product === "ai-sales-agent"
          ? salesAgentPricing.lede
          : packagePricing.lede

  function onProductKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return
    event.preventDefault()
    const index = productTabs.findIndex((item) => item.id === product)
    const next = event.key === "ArrowRight" ? index + 1 : index - 1 + productTabs.length
    const id = productTabs[next % productTabs.length].id
    setProduct(id)
    document.getElementById(`pricing-product-${id}`)?.focus()
  }

  const plans: PlanCard[] =
    product === "websites"
      ? [...group.plans]
      : product === "digital-marketing"
        ? [...digitalMarketingPricing.plans]
        : product === "ai-sales-agent"
          ? [...salesAgentPricing.plans]
          : [...packagePricing.plans]

  const hrefFor = (planId: string) =>
    product === "websites" || product === "package"
      ? `/start?plan=${planId}`
      : product === "digital-marketing"
        ? digitalMarketingPricing.ctaHref
        : salesAgentPricing.ctaHref

  return (
    <section id="pricing" className="scroll-mt-20 bg-[#f4f0e8] pb-20 text-[#17140f] md:pb-0">
      <div className="mx-auto max-w-[1120px] px-[22px] py-11 sm:py-16">
        <Reveal>
          <p className="mb-3.5 text-[0.78rem] font-bold uppercase tracking-[0.14em] text-[#e8431c]">Pricing</p>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={product}
              initial={reduce ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? undefined : { opacity: 0, y: -6 }}
              transition={{ duration: reduce ? 0 : 0.25, ease: EASE }}
            >
              <h2 className="max-w-[760px] whitespace-pre-line font-serif text-[clamp(2.1rem,5vw,3.5rem)] font-normal leading-[1.05] tracking-[-0.02em]">
                {headline}
              </h2>
              <p className="mt-3 max-w-[560px] text-[#645d50]">{lede}</p>
            </motion.div>
          </AnimatePresence>
        </Reveal>

        <div className="mt-8 mb-8 flex flex-wrap items-center justify-between gap-4">
          <div
            className="flex max-w-full overflow-x-auto rounded-[14px] border border-[#d9d2c3] bg-[#faf7f0] p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            role="tablist"
            aria-label="Product pricing"
            onKeyDown={onProductKey}
          >
            {productTabs.map((item) => {
              const selected = item.id === product
              return (
                <button
                  key={item.id}
                  id={`pricing-product-${item.id}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  tabIndex={selected ? 0 : -1}
                  className={cn(
                    "min-h-12 shrink-0 cursor-pointer rounded-[10px] px-[18px] py-2.5 text-left transition-colors",
                    selected ? "bg-[#17140f] text-[#f4f0e8]" : "bg-transparent text-[#17140f]",
                  )}
                  onClick={() => setProduct(item.id)}
                >
                  <span className="block text-[0.95rem] font-bold">{item.label}</span>
                  <span className={cn("block text-[0.75rem]", selected ? "opacity-70" : "text-[#645d50]")}>
                    {item.hint}
                  </span>
                </button>
              )
            })}
          </div>

          {showBillToggle ? (
            <div className="flex items-center gap-2.5 text-[0.9rem]">
              <div className="flex rounded-full border border-[#d9d2c3] bg-[#faf7f0] p-[3px]">
                <button
                  type="button"
                  className={cn(
                    "cursor-pointer rounded-full border-0 px-[15px] py-[7px] text-[0.85rem]",
                    bill === "m" ? "bg-[#17140f] text-[#f4f0e8]" : "bg-transparent text-[#17140f]",
                  )}
                  onClick={() => setBill("m")}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  className={cn(
                    "cursor-pointer rounded-full border-0 px-[15px] py-[7px] text-[0.85rem]",
                    bill === "a" ? "bg-[#17140f] text-[#f4f0e8]" : "bg-transparent text-[#17140f]",
                  )}
                  onClick={() => setBill("a")}
                >
                  Annual
                </button>
              </div>
              <span className="text-[0.8rem] font-bold text-[#e8431c]">Save 15%</span>
            </div>
          ) : null}
        </div>

        {product === "websites" ? (
          <div className="mb-5 flex w-full overflow-x-auto rounded-full border border-[#d9d2c3] bg-[#faf7f0] p-[3px] sm:inline-flex sm:w-auto">
            {pricingGroups.map((item) => {
              const selected = item.id === active
              return (
                <button
                  key={item.id}
                  type="button"
                  className={cn(
                    "min-h-10 flex-1 cursor-pointer rounded-full px-4 py-2 text-sm sm:flex-none",
                    selected ? "bg-[#17140f] text-[#f4f0e8]" : "text-[#17140f]",
                  )}
                  onClick={() => setActive(item.id)}
                >
                  {item.label}
                </button>
              )
            })}
          </div>
        ) : null}

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${product}-${active}-${bill}`}
            className="grid grid-cols-1 items-stretch gap-[26px] md:grid-cols-3 md:gap-[18px]"
            initial={reduce ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: reduce ? 0 : 0.28, ease: EASE }}
          >
            {plans.map((plan) => {
              const pop = plan.popular
              const save =
                plan.separateAmount && plan.separateAmount > plan.amount
                  ? plan.separateAmount - plan.amount
                  : 0
              const monthlyBillable =
                product === "digital-marketing" ||
                product === "ai-sales-agent" ||
                (product === "websites" && group.id === "month")
              const shownPrice = monthlyBillable
                ? displayAmount(plan.amount, bill, true)
                : plan.amount
              const renew =
                plan.renewMonthly != null ? displayAmount(plan.renewMonthly, bill, true) : null
              const unitLabel =
                product === "package"
                  ? "today"
                  : monthlyBillable
                    ? "/month"
                    : product === "websites" && group.id === "once"
                      ? "one-time"
                      : ""

              return (
                <article
                  key={plan.id}
                  className={cn(
                    "relative flex flex-col rounded-[18px] border px-[26px] py-[30px]",
                    pop
                      ? "order-first border-night bg-night text-paper md:order-none md:-my-3.5 md:py-[42px]"
                      : "border-[#d9d2c3] bg-[#faf7f0] text-[#17140f]",
                  )}
                >
                  {pop ? (
                    <span className="absolute -top-[13px] left-[26px] rounded-full bg-accent px-3 py-1.5 text-[0.72rem] font-bold uppercase tracking-[0.1em] text-white">
                      Most popular
                    </span>
                  ) : null}

                  <h3 className="font-serif text-[1.7rem] font-medium tracking-tight text-inherit">
                    {plan.name}
                  </h3>
                  <p className={cn("mt-0.5 mb-5 min-h-[2.7em] text-[0.9rem]", pop ? "text-paper/75" : "text-[#645d50]")}>
                    {plan.tag ?? plan.includes[0] ?? ""}
                  </p>

                  <div>
                    {plan.priceLabel && product === "digital-marketing" && bill === "m" ? (
                      <span className="font-serif text-[clamp(1.45rem,3vw,1.85rem)] leading-none tracking-[-0.03em] text-inherit">
                        {plan.priceLabel}
                      </span>
                    ) : (
                      <span className="font-serif text-[3rem] leading-none tracking-[-0.03em] text-inherit">
                        {formatRupees(shownPrice)}
                      </span>
                    )}
                    {unitLabel ? (
                      <span className={cn("ml-1 text-[0.95rem]", pop ? "text-paper/75" : "text-[#645d50]")}>
                        {unitLabel}
                      </span>
                    ) : null}
                    <span className={cn("mt-1.5 block text-[0.78rem]", pop ? "text-paper/70" : "text-[#645d50]")}>
                      + GST
                      {showBillToggle && bill === "a" ? " · billed annually" : ""}
                    </span>
                  </div>

                  {product === "package" && plan.parts ? (
                    <div
                      className={cn(
                        "mt-5 grid gap-2.5 border-t pt-4 text-[0.92rem]",
                        pop ? "border-paper/25 text-paper" : "border-[#d9d2c3] text-[#17140f]",
                      )}
                    >
                      {plan.parts.map((part) => (
                        <div key={part.label} className="flex justify-between gap-2.5">
                          <span className={pop ? "text-paper/80" : "text-[#645d50]"}>{part.label}</span>
                          <span className="font-medium">{formatRupees(part.amount)}</span>
                        </div>
                      ))}
                      {save > 0 ? (
                        <div className="flex justify-between gap-2.5 font-bold text-accent">
                          <span>Package saving</span>
                          <span>−{formatRupees(save)}</span>
                        </div>
                      ) : null}
                      {renew != null ? (
                        <div
                          className={cn(
                            "flex justify-between gap-2.5 border-t pt-2.5 font-bold",
                            pop ? "border-paper/25 text-paper" : "border-[#d9d2c3] text-[#17140f]",
                          )}
                        >
                          <span>Then every month</span>
                          <span>{formatRupees(renew)}</span>
                        </div>
                      ) : null}
                    </div>
                  ) : (
                    <ul
                      className={cn(
                        "mt-5 grid list-none gap-[11px] p-0 text-[0.93rem]",
                        pop ? "text-paper/85" : "text-[#17140f]",
                      )}
                    >
                      {plan.includes.map((line) => (
                        <li
                          key={line}
                          className="relative pl-[26px] before:absolute before:left-[3px] before:top-[0.4em] before:h-[11px] before:w-[6px] before:rotate-45 before:border-b-2 before:border-r-2 before:border-accent before:content-['']"
                        >
                          {line}
                        </li>
                      ))}
                    </ul>
                  )}

                  <a
                    href={hrefFor(plan.id)}
                    className={cn(
                      "mt-auto block rounded-xl border-[1.5px] px-4 py-3.5 text-center text-sm font-bold no-underline transition-colors",
                      pop
                        ? "border-accent bg-accent text-white hover:brightness-110"
                        : "border-[#17140f] bg-transparent text-[#17140f] hover:bg-[#17140f] hover:text-[#f4f0e8]",
                    )}
                  >
                    Get {plan.name}
                  </a>
                </article>
              )
            })}
          </motion.div>
        </AnimatePresence>

        <p className="mt-8 text-center text-[0.88rem] text-[#645d50]">
          Prices shown exclude GST. No lock-in on monthly plans. Final scope is confirmed in writing.
        </p>
      </div>

      <a
        href={whatsappHref("Hi Zebriyo — I want to talk about pricing.")}
        className="fixed bottom-[calc(14px+env(safe-area-inset-bottom,0px))] left-3.5 right-3.5 z-20 block rounded-xl border-[1.5px] border-[#e8431c] bg-[#e8431c] px-4 py-3.5 text-center text-sm font-bold text-white no-underline md:hidden"
        target="_blank"
        rel="noopener noreferrer"
      >
        Chat on WhatsApp
      </a>
    </section>
  )
}
