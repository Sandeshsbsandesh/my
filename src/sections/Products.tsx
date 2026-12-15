import { useEffect, useRef, useState } from "react"
import { useInView, useReducedMotion } from "framer-motion"
import { ArrowRight, Code2, Megaphone } from "lucide-react"
import { Button } from "../components/Button"
import { Reveal } from "../components/motion"
import { SectionHead } from "../components/SectionHead"
import { cn } from "../lib/cn"

const URL_TEXT = "yourbusiness.in"
const MSG =
  "Hi Meera, following up on the school-fees proposal. Happy to share a quick walkthrough this week."

function wait(ms: number, signal: { stop: boolean }) {
  return new Promise<void>((resolve) => {
    if (signal.stop) {
      resolve()
      return
    }
    const id = window.setTimeout(resolve, ms)
    const check = window.setInterval(() => {
      if (!signal.stop) return
      window.clearTimeout(id)
      window.clearInterval(check)
      resolve()
    }, 50)
    window.setTimeout(() => window.clearInterval(check), ms + 20)
  })
}

async function typeText(
  setText: (value: string) => void,
  full: string,
  speed: number,
  signal: { stop: boolean },
) {
  setText("")
  for (let i = 0; i < full.length; i++) {
    if (signal.stop) return
    setText(full.slice(0, i + 1))
    await wait(speed, signal)
  }
}

function WebsiteDemo({ active, reduce }: { active: boolean; reduce: boolean }) {
  const [step, setStep] = useState(reduce ? 4 : 0)
  const [url, setUrl] = useState(reduce ? URL_TEXT : "")

  useEffect(() => {
    if (reduce) {
      setStep(4)
      setUrl(URL_TEXT)
      return
    }
    if (!active) {
      setStep(0)
      setUrl("")
      return
    }

    let signal = { stop: false }
    let running = true

    async function loop() {
      // Land on the finished card fast — people won't wait for a slow build
      setUrl(URL_TEXT)
      setStep(4)
      await wait(1800, signal)
      if (signal.stop) return

      while (running && !signal.stop) {
        signal = { stop: false }
        const t = signal
        setStep(0)
        setUrl("")
        await wait(180, t)
        if (t.stop) break
        void typeText(setUrl, URL_TEXT, 28, t)
        await wait(420, t)
        if (t.stop) break
        setStep(1)
        await wait(220, t)
        if (t.stop) break
        setStep(2)
        await wait(180, t)
        if (t.stop) break
        setStep(3)
        await wait(180, t)
        if (t.stop) break
        setStep(4)
        await wait(2200, t)
        if (t.stop) break
        setStep(3)
        await wait(200, t)
      }
    }

    void loop()
    return () => {
      running = false
      signal.stop = true
    }
  }, [active, reduce])

  return (
    <div className="relative h-[250px] overflow-hidden rounded-2xl bg-[linear-gradient(160deg,#efe3d4,#f7efe6)]">
      <div className="absolute inset-x-[22px] bottom-[-30px] top-[22px] overflow-hidden rounded-t-[14px] bg-white text-ink shadow-[0_18px_40px_-18px_rgba(60,40,20,0.45)]">
        <div className="flex items-center gap-1.5 border-b border-ink/8 px-3 py-2.5 text-[11px] text-muted">
          <span className="size-2 rounded-full bg-[#e3dbd0]" />
          <span className="size-2 rounded-full bg-[#e3dbd0]" />
          <span className="size-2 rounded-full bg-[#e3dbd0]" />
          <span className="ml-2 min-w-[7.5rem]">
            {url}
            {step < 4 && !reduce ? (
              <span className="ml-px inline-block h-[11px] w-px translate-y-px animate-pulse bg-muted" />
            ) : null}
          </span>
        </div>
        <div className="px-5 py-4">
          <p
            className={cn(
              "font-serif text-[30px] leading-[1.05] tracking-[-0.02em] transition duration-200",
              step >= 1 ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0",
            )}
          >
            Your business,
            <br />
            online.
          </p>
          <span
            className={cn(
              "mt-3 inline-block rounded-full bg-ink px-3.5 py-1.5 text-[12px] font-medium text-paper transition duration-200",
              step >= 2 ? "scale-100 opacity-100" : "scale-90 opacity-0",
            )}
          >
            Book now
          </span>
          <div className="mt-4 flex gap-2.5">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className={cn(
                  "h-[62px] flex-1 rounded-[10px] bg-[#efe6da] transition duration-200",
                  step >= 3 ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0",
                )}
              />
            ))}
          </div>
        </div>
      </div>
      <div
        className={cn(
          "absolute bottom-3.5 right-4 flex items-center gap-2 rounded-full bg-ink px-3.5 py-2 text-[12px] font-semibold text-paper transition duration-200",
          step >= 4 ? "translate-y-0 scale-100 opacity-100" : "translate-y-2 scale-95 opacity-0",
        )}
      >
        <span className="size-2 rounded-full bg-[#2f9e6b]" />
        Preview ready in 24 hours
      </div>
    </div>
  )
}

function AgentDemo({ active, reduce }: { active: boolean; reduce: boolean }) {
  const [phase, setPhase] = useState(reduce ? 4 : 0)
  const [text, setText] = useState(reduce ? MSG : "")
  const [press, setPress] = useState(false)

  useEffect(() => {
    if (reduce) {
      setPhase(4)
      setText(MSG)
      setPress(false)
      return
    }
    if (!active) {
      setPhase(0)
      setText("")
      setPress(false)
      return
    }

    let signal = { stop: false }
    let running = true

    async function loop() {
      // Finished state first so the card reads immediately
      setPhase(4)
      setText(MSG)
      setPress(false)
      await wait(1800, signal)
      if (signal.stop) return

      while (running && !signal.stop) {
        signal = { stop: false }
        const t = signal
        setPhase(0)
        setText("")
        setPress(false)
        await wait(250, t)
        if (t.stop) break
        setPhase(1)
        await wait(280, t)
        if (t.stop) break
        setPhase(2)
        await typeText(setText, MSG, 12, t)
        if (t.stop) break
        await wait(280, t)
        if (t.stop) break
        setPress(true)
        await wait(220, t)
        if (t.stop) break
        setPhase(4)
        setPress(false)
        await wait(2000, t)
        if (t.stop) break
        setPhase(2)
        await wait(180, t)
      }
    }

    void loop()
    return () => {
      running = false
      signal.stop = true
    }
  }, [active, reduce])

  return (
    <div className="relative h-[250px] overflow-hidden rounded-2xl bg-[#23212b]">
      <div className="absolute inset-4 flex flex-col gap-2.5 text-[13px]">
        <div
          className={cn(
            "flex items-center justify-between rounded-xl bg-[#2d2a36] px-3.5 py-2.5 transition duration-200",
            phase >= 1 ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0",
          )}
        >
          <div>
            <p className="font-medium text-paper">Meera Nair</p>
            <p className="text-[12px] text-[#a7a1b0]">Asha Kiran Trust</p>
          </div>
          <span className="rounded-full bg-[#3a3646] px-2.5 py-1 text-[11px] text-[#a7a1b0]">
            New lead · WhatsApp
          </span>
        </div>

        <div
          className={cn(
            "min-h-[92px] rounded-[14px] bg-[#f4efe8] px-3.5 py-3 text-ink transition duration-200",
            phase >= 2 ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0",
            phase >= 4 && "opacity-45",
          )}
        >
          <p className="text-[11px] font-semibold text-muted">Draft to approve</p>
          <p className="mt-1 min-h-[38px] text-[13px] leading-snug">
            {text}
            {phase === 2 && text.length < MSG.length && !reduce ? (
              <span className="ml-px inline-block h-[13px] w-px translate-y-px animate-pulse bg-ink" />
            ) : null}
          </p>
          <div className="mt-2 flex gap-2">
            <span
              className={cn(
                "rounded-full bg-ink px-3.5 py-1.5 text-[12px] font-semibold text-paper transition",
                press && "scale-90 bg-[#2f9e6b]",
              )}
            >
              Approve
            </span>
            <span className="rounded-full bg-[#e6dccf] px-3.5 py-1.5 text-[12px] font-semibold text-ink">
              Edit
            </span>
          </div>
        </div>

        <div
          className={cn(
            "max-w-[80%] self-end rounded-[14px_14px_4px_14px] bg-[#1f6f4d] px-3.5 py-2 text-[#eafff4] transition duration-200",
            phase >= 4 ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0",
          )}
        >
          Sent on WhatsApp ✓
        </div>
      </div>
    </div>
  )
}

function ProductNo({ n, dark = false }: { n: string; dark?: boolean }) {
  return (
    <div className="mb-1 flex items-center justify-between gap-3">
      <p
        className={cn(
          "font-serif text-[clamp(2.4rem,4vw,3rem)] leading-none tracking-[-0.04em]",
          dark ? "text-paper/20" : "text-ink/[0.12]",
        )}
        aria-hidden="true"
      >
        {n}
      </p>
      <p
        className={cn(
          "text-[11px] font-semibold uppercase tracking-[0.16em]",
          dark ? "text-[#ff8f70]" : "text-accent",
        )}
      >
        Product {n.replace(/^0/, "")}
      </p>
    </div>
  )
}

/** Animated dual-product section — website build + AI agent approve loop. */
export function Products() {
  const reduce = useReducedMotion() ?? false
  const ref = useRef<HTMLElement>(null)
  const inView = useInView(ref, { amount: 0.12, margin: "0px 0px -8% 0px" })

  return (
    <section
      ref={ref}
      id="products"
      className="relative scroll-mt-20 overflow-hidden bg-foam"
    >
      <div className="wrap relative py-16 sm:py-20">
        <SectionHead
          kicker="Products"
          title={
            <>
              Four products. <span className="italic text-accent">One Zebriyo.</span>
            </>
          }
          lede="Websites, AI Sales Agent, Digital Marketing, and Custom Software — built for Indian businesses."
        />

        <div id="product-list" className="mt-10 grid scroll-mt-24 gap-4 lg:grid-cols-2">
          <Reveal>
            <article className="flex h-full flex-col gap-3 overflow-hidden rounded-3xl border border-line bg-paper p-5 sm:p-6">
              <ProductNo n="01" />
              <WebsiteDemo active={inView} reduce={reduce} />
              <h3 className="mt-1 font-serif text-[clamp(1.75rem,3vw,2rem)] leading-none tracking-[-0.02em]">
                Websites
              </h3>
              <p className="max-w-[44ch] text-sm leading-relaxed text-muted">
                We build it, you approve it. Preview in 24 hours at a fixed price.
              </p>
              <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-2">
                <span className="text-sm font-semibold text-ink">Care from ₹1,999/month</span>
                <Button href="/start" jelly className="px-5">
                  Get a website preview
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Button>
              </div>
            </article>
          </Reveal>

          <Reveal delay={0.04}>
            <article className="flex h-full flex-col gap-3 overflow-hidden rounded-3xl bg-night p-5 text-paper sm:p-6">
              <ProductNo n="02" dark />
              <AgentDemo active={inView} reduce={reduce} />
              <h3 className="mt-1 font-serif text-[clamp(1.75rem,3vw,2rem)] leading-none tracking-[-0.02em]">
                AI Sales Agent
              </h3>
              <p className="max-w-[44ch] text-sm leading-relaxed text-paper/55">
                Follows up with leads from WhatsApp and Meta Lead Ads. Nothing sends without your
                approval.
              </p>
              <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-2">
                <span className="text-sm font-semibold text-paper">Monthly plan</span>
                <Button href="/ai-sales-agent" jelly variant="light" className="px-5">
                  See the agent
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Button>
              </div>
            </article>
          </Reveal>

          <Reveal delay={0.08}>
            <article className="flex h-full flex-col gap-3 overflow-hidden rounded-3xl border border-line bg-paper p-5 sm:p-6">
              <ProductNo n="03" />
              <div
                className="grid size-12 place-items-center rounded-2xl bg-[#F04420]/10 text-accent"
                aria-hidden="true"
              >
                <Megaphone className="size-5" strokeWidth={1.75} />
              </div>
              <h3 className="mt-1 font-serif text-[clamp(1.75rem,3vw,2rem)] leading-none tracking-[-0.02em]">
                Digital Marketing
              </h3>
              <p className="max-w-[44ch] text-sm leading-relaxed text-muted">
                Social, Meta & Google Ads, influencers, and lead generation — growth campaigns for Indian
                businesses.
              </p>
              <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-2">
                <span className="text-sm font-semibold text-ink">Monthly retainer</span>
                <Button href="/digital-marketing" jelly className="px-5">
                  See marketing
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Button>
              </div>
            </article>
          </Reveal>

          <Reveal delay={0.12}>
            <article className="flex h-full flex-col gap-3 overflow-hidden rounded-3xl border border-line bg-paper p-5 sm:p-6">
              <ProductNo n="04" />
              <div
                className="grid size-12 place-items-center rounded-2xl bg-ink/[0.06] text-ink"
                aria-hidden="true"
              >
                <Code2 className="size-5" strokeWidth={1.75} />
              </div>
              <h3 className="mt-1 font-serif text-[clamp(1.75rem,3vw,2rem)] leading-none tracking-[-0.02em]">
                Custom Software
              </h3>
              <p className="max-w-[44ch] text-sm leading-relaxed text-muted">
                Bespoke software and business systems — built around how your team actually works.
              </p>
              <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-2">
                <span className="text-sm font-semibold text-ink">Scoped projects</span>
                <Button href="/custom-software" jelly className="px-5">
                  See software
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Button>
              </div>
            </article>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
