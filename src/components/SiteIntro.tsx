import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { cn } from "../lib/cn"

const LAYERS = [
  { text: "Customers are searching.", tone: "cream", size: "s1" },
  { text: "Invisible online?", tone: "ink", size: "s2" },
  { text: "We build digital.", tone: "cream", size: "s3" },
  { text: "You grow.", tone: "ink", size: "s4" },
  { text: "You’re in the right place.", tone: "cream", size: "s5" },
] as const

const PERIOD = 2.3
const HOLD = 600
/** Hold last line, then scroll intro up to hero. */
const LAST_HOLD_MS = 200
const EXIT_MS = 620

type SiteIntroProps = {
  onHero: () => void
  onDone: () => void
  /** Keep overlay for replay (used by /intro). */
  preview?: boolean
}

function ensureIntroFonts() {
  const id = "zebriyo-intro-fonts"
  if (document.getElementById(id)) return
  const link = document.createElement("link")
  link.id = id
  link.rel = "stylesheet"
  link.href =
    "https://fonts.googleapis.com/css2?family=Archivo+Black&family=Jost:wght@500;600&display=swap"
  document.head.appendChild(link)
}

/** Pendulum wipe intro — sentences revealed by swinging weight. */
export function SiteIntro({ onHero, onDone, preview = false }: SiteIntroProps) {
  const heroRef = useRef<HTMLElement>(null)
  const pendRef = useRef<HTMLDivElement>(null)
  const strRef = useRef<HTMLDivElement>(null)
  const wtRef = useRef<HTMLDivElement>(null)
  const shadowRef = useRef<HTMLDivElement>(null)
  const taglineRef = useRef<HTMLDivElement>(null)
  const layerRefs = useRef<Array<HTMLDivElement | null>>([])
  const [settled, setSettled] = useState(false)
  const [exiting, setExiting] = useState(false)
  const [runId, setRunId] = useState(0)
  const doneOnce = useRef(false)

  useEffect(() => {
    ensureIntroFonts()
    document.body.classList.add("site-intro-on")
    return () => document.body.classList.remove("site-intro-on")
  }, [])

  useEffect(() => {
    const hero = heroRef.current
    const pend = pendRef.current
    const str = strRef.current
    const wt = wtRef.current
    const shadow = shadowRef.current
    const tagline = taglineRef.current
    if (!hero || !pend || !str || !wt || !shadow || !tagline) return

    doneOnce.current = false
    setSettled(false)
    setExiting(false)

    const layers: Array<HTMLDivElement | null> = [null, ...layerRefs.current]
    let W = 0
    let H = 0
    let cx = 0
    let pivotY = 0
    let bobY = 0
    let L = 0
    let AMP = 0
    let raf = 0
    let t0 = 0
    let finished = false

    function measure() {
      W = hero!.clientWidth
      H = hero!.clientHeight
      cx = W / 2
      pivotY = -0.9 * H
      bobY = 0.7 * H
      L = bobY - pivotY
      const textTop = 0.17 * H
      AMP = Math.atan((W / 2 + 30) / (textTop - pivotY))
      pend!.style.top = `${pivotY}px`
      str!.style.height = `${L}px`
      wt!.style.top = `${L}px`
      shadow!.style.top = `${bobY + 150}px`
      tagline!.style.top = `${bobY + 178}px`
    }

    const lineX = (y: number, th: number) => cx + Math.tan(th) * (y - pivotY)
    const leftOf = (th: number) =>
      `polygon(-10px -10px, ${lineX(-10, th)}px -10px, ${lineX(H + 10, th)}px ${H + 10}px, -10px ${H + 10}px)`
    const rightOf = (th: number) =>
      `polygon(${lineX(-10, th)}px -10px, ${W + 10}px -10px, ${W + 10}px ${H + 10}px, ${lineX(H + 10, th)}px ${H + 10}px)`

    function show(layer: HTMLDivElement | null, clip: string) {
      if (!layer) return
      layer.style.visibility = "visible"
      layer.style.clipPath = clip
    }

    function draw(
      th: number,
      oldL: HTMLDivElement | null,
      newL: HTMLDivElement | null,
      movingRight = true,
    ) {
      layers.forEach((l) => {
        if (l) l.style.visibility = "hidden"
      })
      if (newL === oldL) {
        show(newL, "none")
      } else if (movingRight) {
        show(newL, leftOf(th))
        show(oldL, rightOf(th))
      } else {
        show(newL, rightOf(th))
        show(oldL, leftOf(th))
      }
      pend!.style.transform = `rotate(${-th}rad)`
      const bx = Math.sin(th) * L
      shadow!.style.transform = `translateX(${bx}px) scale(${1 - Math.abs(th) * 0.6})`
      shadow!.style.opacity = String(1 - Math.abs(th) * 1.2)
    }

    function finish() {
      if (finished) return
      finished = true
      const last = layers[layers.length - 1]
      draw(0, last, last)
      setSettled(true)
      if (preview) return
      if (doneOnce.current) return
      doneOnce.current = true
      // 0.2s after last line, scroll the intro panel up to reveal hero.
      window.setTimeout(() => {
        window.scrollTo({ top: 0, left: 0, behavior: "auto" })
        document.getElementById("hero")?.scrollIntoView({ behavior: "instant" as ScrollBehavior, block: "start" })
        setExiting(true)
        onHero()
      }, LAST_HOLD_MS)
      window.setTimeout(() => onDone(), LAST_HOLD_MS + EXIT_MS)
    }

    function tick(now: number) {
      const t = (now - t0) / 1000
      const last = layers[layers.length - 1]
      if (t < 0) {
        draw(-AMP, null, null, true)
        raf = requestAnimationFrame(tick)
        return
      }

      const wipes = layers.length - 1
      const wipeTime = (wipes * PERIOD) / 2

      // Last line is fully in — hold briefly, then scroll up to hero.
      if (t >= wipeTime) {
        finish()
        return
      }

      const k = Math.floor(t / (PERIOD / 2))
      const oldL = layers[k]
      const newL = layers[k + 1]
      const right = k % 2 === 0
      const th = -AMP * Math.cos((2 * Math.PI * t) / PERIOD)
      draw(th, oldL, newL, right)
      raf = requestAnimationFrame(tick)
    }

    function start() {
      cancelAnimationFrame(raf)
      finished = false
      hero!.classList.remove("settled")
      setSettled(false)
      measure()
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        finish()
        return
      }
      t0 = performance.now() + HOLD
      raf = requestAnimationFrame(tick)
    }

    const onResize = () => {
      measure()
      if (finished) draw(0, layers.at(-1) ?? null, layers.at(-1) ?? null)
    }

    window.addEventListener("resize", onResize)
    start()

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener("resize", onResize)
    }
  }, [onDone, onHero, preview, runId])

  return createPortal(
    <div
      className={cn("site-intro site-intro-pendulum", exiting && "reveal", settled && "settled")}
      aria-hidden="true"
    >
      <section className="si-pend-hero" ref={heroRef} id="si-pend-hero">
        {LAYERS.map((layer, index) => (
          <div
            key={layer.text}
            className={cn("si-pend-layer", layer.size, layer.tone)}
            ref={(node) => {
              layerRefs.current[index] = node
            }}
          >
            <h2>{layer.text}</h2>
          </div>
        ))}

        <div className="si-pend-shadow" ref={shadowRef} />
        <div className="si-pendulum" ref={pendRef}>
          <div className="si-pend-string" ref={strRef} />
          <div className="si-pend-weight" ref={wtRef}>
            <div className="si-pend-hook" />
            <div className="si-pend-tag">
              <svg viewBox="0 0 120 120" aria-hidden>
                <circle cx="60" cy="60" r="22" fill="#EF7A5A" fillOpacity=".22" />
                <circle cx="60" cy="60" r="11" fill="#EF7A5A" />
                <g className="si-pend-orbit">
                  <circle
                    cx="60"
                    cy="60"
                    r="42"
                    fill="none"
                    stroke="#EF7A5A"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeDasharray="190 400"
                  />
                </g>
              </svg>
            </div>
          </div>
        </div>

        <div className="si-pend-tagline" ref={taglineRef}>
          Websites<span>·</span>Digital Marketing<span>·</span>AI Sales Agent<span>·</span>Custom Software
        </div>
      </section>

      {preview ? (
        <button
          type="button"
          className="si-pend-replay"
          onClick={() => {
            doneOnce.current = false
            setRunId((n) => n + 1)
          }}
        >
          ↻ Replay
        </button>
      ) : null}
    </div>,
    document.body,
  )
}
