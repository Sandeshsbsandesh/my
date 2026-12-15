import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { motion, useReducedMotion } from "framer-motion"
import { ArrowRight } from "lucide-react"
import { useLocation } from "react-router-dom"
import { Button } from "../components/Button"
import { cn } from "../lib/cn"
import { PREVIEW_EVENT } from "../lib/links"
import { pinScrollTop, startSmoothScroll, stopSmoothScroll } from "../components/SmoothScroll"
import { shatter } from "../lib/shatter"
import { HeroProducts } from "./HeroProducts"

function hashSkipsHeroGate(hash: string) {
  const id = hash.startsWith("#") ? hash.slice(1) : hash
  return Boolean(id) && id !== "hero"
}

const HOLD_MS = 1600
const READ_MS = 2800

type Advantage = {
  n: string
  label: string
  title: string
  line: string
  text: string
  wide: boolean
}
const WIPES = {
  right: ["inset(0 0 0 100%)", "inset(0 0 0 0)"],
  left: ["inset(0 100% 0 0)", "inset(0 0 0 0)"],
  up: ["inset(0 0 100% 0)", "inset(0 0 0 0)"],
  down: ["inset(100% 0 0 0)", "inset(0 0 0 0)"],
  circle: ["circle(0% at 50% 62%)", "circle(150% at 50% 62%)"],
  slant: ["polygon(0 0, 0 0, -40% 100%, 0 100%)", "polygon(0 0, 140% 0, 100% 100%, -40% 100%)"],
} as const

const SCENES: Array<{
  id: string
  label: string
  theme: string
  hold: number
  from: keyof typeof WIPES
  enter: number
  title: string
  ice?: string
  next?: string
  accent?: string
  eyebrow?: string
  sub: string
  button: "primary" | "light"
  link: "secondary" | "night"
  primaryCta?: { label: string; href: string }
  secondaryCta?: { label: string; href: string }
  showName?: boolean
  points?: Advantage[]
}> = [
  {
    id: "preview",
    label: "Products",
    theme: "hero-scene-cream",
    hold: 2400,
    from: "right",
    enter: 700,
    title: "Digital products that move you forward.",
    ice: "forward",
    next: "online",
    eyebrow: "Zebriyo — digital products & technology",
    sub: "From websites to intelligent sales automation. Discover what you can build with Zebriyo.",
    button: "primary",
    link: "secondary",
    primaryCta: { label: "Explore our products", href: "/#products" },
    secondaryCta: { label: "Open Workspace", href: "/workspace" },
    showName: false,
  },
  {
    id: "simple",
    label: "Websites",
    theme: "hero-scene-night",
    hold: HOLD_MS + 1100,
    from: "circle",
    enter: 700,
    title: "Your digital identity.",
    accent: "identity.",
    eyebrow: "Product — Websites",
    sub: "Done-for-you sites for business and creators. Preview in 24 hours. Care from ₹1,999/month.",
    button: "light",
    link: "night",
    primaryCta: { label: "Get My Preview", href: "/start" },
    secondaryCta: { label: "Explore Our Work", href: "/work" },
    showName: true,
  },
  {
    id: "care",
    label: "Sales AI",
    theme: "hero-scene-heat",
    hold: HOLD_MS,
    from: "slant",
    enter: 700,
    title: "Your intelligent sales assistant.",
    eyebrow: "Product — AI Sales Agent",
    sub: "Lead management, AI follow-ups, and reply detection — a virtual sales executive that works 24/7.",
    button: "primary",
    link: "night",
    primaryCta: { label: "See AI Sales Agent", href: "/ai-sales-agent" },
    secondaryCta: { label: "See Workspace", href: "/workspace" },
    showName: false,
  },
  {
    id: "identity",
    label: "Presence",
    theme: "hero-scene-cream",
    hold: READ_MS + 500,
    from: "up",
    enter: 700,
    title: "What Zebriyo builds.",
    sub: "Products that help you show up and sell.",
    button: "primary",
    link: "secondary",
    points: [
      {
        n: "01",
        label: "Websites",
        title: "Digital identity",
        line: "A site that looks as good as the work you do.",
        text: "Business, Instagram, influencer, and portfolio websites — preview in a day, care that keeps them sharp.",
        wide: true,
      },
      {
        n: "02",
        label: "Sales AI",
        title: "AI Sales Agent",
        line: "Follow-ups that never sleep.",
        text: "Upload leads, run sequences, and let AI draft personalised messages your team can approve or send.",
        wide: false,
      },
      {
        n: "03",
        label: "Workspace",
        title: "One login",
        line: "Switch products without juggling tools.",
        text: "Zebriyo Workspace holds subscriptions and opens each product dashboard on its own.",
        wide: false,
      },
      {
        n: "04",
        label: "Automation",
        title: "Business systems",
        line: "From first click to closed deal.",
        text: "Websites capture interest. AI Sales Agent nurtures it. Shared platform services keep tenants isolated and auditable.",
        wide: true,
      },
    ],
  },
  {
    id: "growth",
    label: "Growth",
    theme: "hero-scene-night",
    hold: READ_MS + 500,
    from: "down",
    enter: 700,
    title: "What keeps working.",
    sub: "After launch — presence, pipeline, and follow-through.",
    button: "light",
    link: "night",
    points: [
      {
        n: "05",
        label: "Enquiries",
        title: "More conversations",
        line: "Turn visits into WhatsApp and email leads.",
        text: "Clear CTAs on your site, then sequences that keep warm prospects moving.",
        wide: false,
      },
      {
        n: "06",
        label: "Follow-ups",
        title: "Never go quiet",
        line: "AI drafts the next message from real context.",
        text: "No invented promises — only lead history, your knowledge base, and the stage you’re in.",
        wide: true,
      },
      {
        n: "07",
        label: "Pipeline",
        title: "Sales visibility",
        line: "See who is ready, waiting, or cold.",
        text: "Stages, replies, and meetings in one product dashboard — not buried in a shared inbox.",
        wide: true,
      },
      {
        n: "08",
        label: "Scale",
        title: "Room to grow",
        line: "Add products as your business needs them.",
        text: "Start with a website, activate AI Sales Agent, then expand into WhatsApp and analytics without rebuilding.",
        wide: false,
      },
    ],
  },
]

function introRequested() {
  if (typeof window === "undefined") return false
  return new URLSearchParams(window.location.search).get("intro") === "1"
}

function MaskLine({ text, ice, next }: { text: string; ice: string; next?: string }) {
  const iceAt = text.indexOf(ice)
  const letters = Array.from(ice).map((letter, index) => (
    <span key={index} className="hero-ice-letter" style={{ ["--n" as string]: index }} aria-hidden="true">
      <span className="hero-ice-face">{letter}</span>
      <span className="hero-ice-glass">{letter}</span>
      <span className="hero-ice-sheen">{letter}</span>
    </span>
  ))
  return (
    <span className="hero-line">
      <span>
        {text.slice(0, iceAt)}
        {next ? (
          <span className="hero-swap">
            <span className="hero-swap-out" aria-hidden="true">
              {next}
            </span>
            <span className="hero-ice hero-swap-in" aria-label={ice}>
              {letters}
            </span>
          </span>
        ) : (
          <span className="hero-ice" aria-label={ice}>
            {letters}
          </span>
        )}
        {text.slice(iceAt + ice.length)}
      </span>
    </span>
  )
}

function WipeTitle({ text, accent }: { text: string; accent?: string }) {
  return (
    <p className="font-serif text-[clamp(2.5rem,7vw,5.5rem)] leading-[0.92] tracking-[-0.035em]" aria-hidden="true">
      {text.split(" ").map((word, index) => (
        <span key={`${word}-${index}`} className="hero-scene-word" style={{ ["--i" as string]: index }}>
          <span className={accent && word.toLowerCase().startsWith(accent.replace(".", "").toLowerCase()) ? "italic text-[#F04420]" : undefined}>
            {word}
          </span>
        </span>
      ))}
    </p>
  )
}

const PANEL_IN = {
  left: { clipPath: "inset(0 100% 0 0)", x: -36, y: 0 },
  right: { clipPath: "inset(0 0 0 100%)", x: 36, y: 0 },
  up: { clipPath: "inset(0 0 100% 0)", x: 0, y: -32 },
  down: { clipPath: "inset(100% 0 0 0)", x: 0, y: 32 },
} as const

function AdvantageSpread({ scene, run }: { scene: (typeof SCENES)[number]; run: boolean }) {
  const reduce = useReducedMotion()
  const night = scene.theme === "hero-scene-night"
  const directions = scene.id === "growth" ? (["right", "down", "up", "left"] as const) : (["left", "up", "down", "right"] as const)
  const settled = { clipPath: "inset(0% 0% 0% 0%)", x: 0, y: 0 }
  return (
    <div className="absolute inset-x-0 top-0 bottom-[6.75rem]">
      <div className="wrap flex h-full min-h-0 flex-col py-5 sm:py-6">
        <p className="text-[11px] font-medium uppercase tracking-[0.16em]">
          <span className="mr-2 inline-block size-1.5 translate-y-[-1px] rounded-full bg-[#F04420]" aria-hidden="true" />
          {scene.title}
        </p>
        <div className="mt-3 grid min-h-0 flex-1 grid-cols-1 gap-2 sm:grid-cols-12 sm:grid-rows-2 sm:gap-3">
          {scene.points?.map((point, index) => (
            <motion.article
              key={point.n}
              initial={PANEL_IN[directions[index]]}
              animate={reduce || run ? settled : PANEL_IN[directions[index]]}
              transition={{
                duration: reduce ? 0 : 0.55,
                delay: reduce || !run ? 0 : 0.2 + index * 0.62,
                ease: [0.77, 0, 0.18, 1],
              }}
              className={cn(
                "flex min-h-0 flex-col justify-between overflow-hidden rounded-2xl px-4 py-3 sm:p-5",
                point.wide ? "sm:col-span-7" : "sm:col-span-5",
                night
                  ? point.wide
                    ? "bg-[#f8f5ed] text-[#10131b]"
                    : "bg-[#23262f] text-[#f8f5ed]"
                  : point.wide
                    ? "bg-[#10131b] text-[#f8f5ed]"
                    : "bg-white text-[#10131b]",
              )}
            >
              <div>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-serif text-[2rem] italic leading-none text-[#F04420] sm:text-[clamp(2.4rem,4vw,3.8rem)]">{point.n}</span>
                  <span className="text-[10px] font-medium uppercase tracking-[0.16em] opacity-70">{point.label}</span>
                </div>
                <h2 className="mt-2 font-serif text-[1.35rem] leading-[0.95] tracking-[-0.03em] sm:mt-3 sm:text-[clamp(1.55rem,2.2vw,2.35rem)]">{point.title}</h2>
              </div>
              <div className="mt-2 sm:mt-3">
                <p className="text-sm leading-snug sm:text-[15px]">{point.line}</p>
                <p className="mt-1.5 hidden text-[13px] leading-snug opacity-75 sm:line-clamp-2 lg:line-clamp-3">{point.text}</p>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </div>
  )
}

export function Hero({ hold = false, embed = false }: { hold?: boolean; embed?: boolean }) {
  const reduce = useReducedMotion()
  const { hash } = useLocation()
  const fromIntro = useRef(embed || introRequested()).current
  const sceneRefs = useRef<Array<HTMLElement | null>>([])
  const settledRef = useRef(0)
  const shownRef = useRef(0)
  const touchY = useRef<number | null>(null)
  const [play, setPlay] = useState(false)
  const [business, setBusiness] = useState("")
  const [paused, setPaused] = useState(false)
  const [shown, setShown] = useState(0)
  const [settled, setSettled] = useState(0)
  // After slide 2 lands once, never pin the page again (carousel loops used to yank scroll back to hero)
  // Deep links like /#pricing must skip the gate or pinScrollTop fights the hash scroll
  const [gateDone, setGateDone] = useState(() => hashSkipsHeroGate(typeof window !== "undefined" ? window.location.hash : ""))

  const skipGate = gateDone || hashSkipsHeroGate(hash)
  const pageLocked = !skipGate && (shown === 0 || (shown === 1 && settled < 1))

  useEffect(() => {
    if (hashSkipsHeroGate(hash)) {
      setGateDone(true)
      startSmoothScroll()
    }
  }, [hash])

  useEffect(() => {
    shownRef.current = shown
  }, [shown])

  useEffect(() => {
    settledRef.current = settled
    if (settled >= 1) setGateDone(true)
  }, [settled])

  useEffect(() => {
    if (reduce) {
      setPlay(true)
      return
    }
    if (fromIntro || hold) return
    setPlay(true)
  }, [fromIntro, hold, reduce])

  useEffect(() => {
    if (!fromIntro || reduce) return
    const onMessage = (event: MessageEvent) => {
      if (event.data === "intro-go") setPlay(true)
    }
    window.addEventListener("message", onMessage)
    const fallback = window.setTimeout(() => setPlay(true), 12000)
    return () => {
      window.removeEventListener("message", onMessage)
      window.clearTimeout(fallback)
    }
  }, [fromIntro, reduce])

  useLayoutEffect(() => {
    if (shown === settledRef.current) return
    const next = sceneRefs.current[shown]
    const prev = sceneRefs.current[settledRef.current]
    if (reduce || !next || !prev) {
      settledRef.current = shown
      setSettled(shown)
      return
    }
    if (settledRef.current === 0 && shown === 1) {
      return shatter(prev, next, () => {
        settledRef.current = shown
        setSettled(shown)
      })
    }
    let dropped = false
    const wipe = WIPES[SCENES[shown].from]
    next.style.clipPath = wipe[0]
    const clip = next.animate([{ clipPath: wipe[0] }, { clipPath: wipe[1] }], {
      duration: SCENES[shown].enter,
      easing: "cubic-bezier(.77,0,.18,1)",
      fill: "both",
    })
    next.querySelector(".hero-scene-art")?.animate([{ transform: "scale(1.18)" }, { transform: "scale(1)" }], {
      duration: 1800,
      easing: "cubic-bezier(.2,.8,.2,1)",
      fill: "both",
    })
    prev.querySelector(".hero-scene-art")?.animate([{ transform: "scale(1)" }, { transform: "scale(0.96)" }], {
      duration: 1100,
      easing: "cubic-bezier(.77,0,.18,1)",
      fill: "both",
    })
    clip.onfinish = () => {
      if (dropped) return
      next.style.clipPath = ""
      settledRef.current = shown
      setSettled(shown)
    }
    return () => {
      dropped = true
      clip.cancel()
      next.style.clipPath = ""
    }
  }, [shown, reduce])

  useEffect(() => {
    if (!play || reduce || paused) return
    const timer = window.setTimeout(() => setShown((current) => (current + 1) % SCENES.length), SCENES[shown].hold)
    return () => window.clearTimeout(timer)
  }, [play, reduce, paused, shown])

  useEffect(() => {
    const onPreview = () => {
      settledRef.current = 0
      setGateDone(false)
      setShown(0)
      setSettled(0)
      setPaused(false)
      if (reduce || hold) {
        setPlay(true)
        return
      }
      setPlay(false)
      window.requestAnimationFrame(() => setPlay(true))
    }
    window.addEventListener(PREVIEW_EVENT, onPreview)
    return () => window.removeEventListener(PREVIEW_EVENT, onPreview)
  }, [hold, reduce])

  // First visit only: lock page until slide 2 settles. After that, carousel must not yank scroll.
  useEffect(() => {
    function goToSlide2() {
      if (skipGate || shownRef.current !== 0) return false
      stopSmoothScroll()
      pinScrollTop()
      setShown(1)
      return true
    }

    function onKey(event: KeyboardEvent) {
      const target = event.target
      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) return
      if (event.key === "ArrowRight") {
        if (!skipGate && shownRef.current === 0) {
          event.preventDefault()
          goToSlide2()
          return
        }
        setShown((current) => (current + 1) % SCENES.length)
      }
      if (event.key === "ArrowLeft") {
        if (pageLocked) {
          event.preventDefault()
          return
        }
        setShown((current) => (current - 1 + SCENES.length) % SCENES.length)
      }
      if (event.key === "ArrowDown" || event.key === "PageDown" || event.key === " ") {
        if (!pageLocked) return
        event.preventDefault()
        pinScrollTop()
        if (shownRef.current === 0) goToSlide2()
      }
    }

    function onWheel(event: WheelEvent) {
      if (!pageLocked) return
      event.preventDefault()
      pinScrollTop()
      if (shownRef.current === 0 && event.deltaY > 4) goToSlide2()
    }

    function onTouchStart(event: TouchEvent) {
      touchY.current = event.touches[0]?.clientY ?? null
    }

    function onTouchMove(event: TouchEvent) {
      if (!pageLocked || touchY.current == null) return
      const y = event.touches[0]?.clientY
      if (y == null) return
      event.preventDefault()
      pinScrollTop()
      if (shownRef.current === 0 && touchY.current - y > 24) {
        touchY.current = null
        goToSlide2()
      }
    }

    if (pageLocked) {
      stopSmoothScroll()
      pinScrollTop()
    } else {
      startSmoothScroll()
    }

    window.addEventListener("keydown", onKey)
    window.addEventListener("wheel", onWheel, { passive: false, capture: true })
    window.addEventListener("touchstart", onTouchStart, { passive: true, capture: true })
    window.addEventListener("touchmove", onTouchMove, { passive: false, capture: true })
    return () => {
      window.removeEventListener("keydown", onKey)
      window.removeEventListener("wheel", onWheel, true)
      window.removeEventListener("touchstart", onTouchStart, true)
      window.removeEventListener("touchmove", onTouchMove, true)
      if (pageLocked) startSmoothScroll()
    }
  }, [pageLocked, skipGate])

  const previewHref = business.trim() ? `/start?name=${encodeURIComponent(business.trim())}` : "/start"

  return (
    <section
      id="hero"
      className={cn(
        "scroll-mt-24 relative min-h-[calc(100svh-4rem-1px)] overflow-hidden supports-[height:100dvh]:min-h-[calc(100dvh-4rem-1px)]",
        (play || reduce) && "hero-ready",
      )}
    >
      {SCENES.map((scene, index) => {
        const visible = index === shown || index === settled
        return (
          <section
            key={scene.id}
            ref={(node) => {
              sceneRefs.current[index] = node
            }}
            className={cn("hero-scene", scene.theme, visible && "on")}
            style={{ zIndex: index === shown ? 3 : index === settled ? 2 : 1 }}
            aria-label={scene.label}
            aria-hidden={index !== shown}
          >
            <div className="hero-scene-art" aria-hidden="true">
              <div className={cn("hero-scene-drift", (scene.points || scene.id === "preview") && "is-still")}>
                {scene.id === "preview" ? (
                  <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_78%_45%,rgba(240,68,32,0.09),transparent_45%),radial-gradient(ellipse_at_10%_90%,rgba(16,19,27,0.05),transparent_45%)]" />
                ) : null}
                {scene.id === "simple" || scene.id === "care" ? <div className="hero-scene-mark" /> : null}
              </div>
            </div>
            {scene.points ? <AdvantageSpread scene={scene} run={index === shown || index === settled} /> : null}
            {scene.id === "preview" ? (
              <HeroProducts run={(play || Boolean(reduce)) && (index === shown || index === settled)} previewHref={previewHref} />
            ) : null}
            {scene.points || scene.id === "preview" ? null : <div className="hero-scene-copy">
              <div className="wrap">
                {scene.eyebrow ? (
                  <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-ink-soft">
                    <span className="mr-2 inline-block size-1.5 translate-y-[-1px] rounded-full bg-[#F04420]" aria-hidden="true" />
                    {scene.eyebrow.includes(" — ") ? (
                      <>
                        {scene.eyebrow.split(" — ")[0]} —{" "}
                        <span
                          className={cn(
                            "rounded-sm px-1.5 py-0.5 tracking-[0.14em]",
                            scene.theme === "hero-scene-night"
                              ? "bg-[#F04420] text-white"
                              : scene.theme === "hero-scene-heat"
                                ? "bg-white/20 text-white"
                                : "bg-[#F04420]/12 text-[#F04420]",
                          )}
                        >
                          {scene.eyebrow.split(" — ")[1]}
                        </span>
                      </>
                    ) : (
                      scene.eyebrow
                    )}
                  </p>
                ) : null}
                {scene.ice ? (
                  <h1 className="mt-4 max-w-[18ch] font-serif text-[clamp(2.5rem,7vw,5.5rem)] leading-[0.92] tracking-[-0.035em]">
                    <MaskLine text={scene.title} ice={scene.ice} next={scene.next} />
                  </h1>
                ) : (
                  <WipeTitle text={scene.title} accent={scene.accent} />
                )}
                <p className="hero-scene-rise mt-5 max-w-[38ch] text-lg leading-snug sm:text-xl">{scene.sub}</p>
                {scene.showName ? (
                  <label className="hero-scene-rise late mt-6 block max-w-sm">
                    <span className="text-sm opacity-80">Your business or creator name</span>
                    <input
                      value={business}
                      onChange={(event) => setBusiness(event.target.value)}
                      onFocus={() => setPaused(true)}
                      onBlur={() => setPaused(false)}
                      placeholder="Enter name here"
                      maxLength={32}
                      autoComplete="organization"
                      className="mt-1.5 w-full rounded-xl border border-black/10 bg-white px-3.5 py-2.5 text-base text-[#10131B] outline-none placeholder:text-[#5c574e]/70 focus-visible:border-[#10131B]"
                    />
                  </label>
                ) : null}
                <div className="hero-scene-rise late mt-6 flex flex-col gap-3 sm:flex-row">
                  <Button
                    href={
                      scene.showName && scene.primaryCta?.href === "/start"
                        ? previewHref
                        : scene.primaryCta?.href || previewHref
                    }
                    variant={scene.button}
                    jelly
                    className="w-full sm:w-auto"
                  >
                    {scene.primaryCta?.label || "Get My Preview"}
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Button>
                  <Button
                    href={scene.secondaryCta?.href || "/work"}
                    variant={scene.link}
                    pill
                    className="w-full sm:w-auto"
                  >
                    {scene.secondaryCta?.label || "Explore Our Work"}
                  </Button>
                </div>
              </div>
            </div>}
          </section>
        )
      })}
      <div className={cn("hero-scene-bar", SCENES[shown].theme)}>
        <div className="wrap flex gap-3.5" role="tablist" aria-label="Hero scenes">
          {SCENES.map((scene, index) => (
            <button
              key={scene.id}
              type="button"
              role="tab"
              aria-selected={shown === index}
              className={cn("hero-seg", index < shown && "is-done", index === shown && "is-on")}
              onClick={() => setShown(index)}
            >
              <span className="hero-seg-track">
                <span className="hero-seg-fill" style={index === shown ? { animationDuration: `${scene.hold}ms` } : undefined} />
              </span>
              {scene.label}
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
