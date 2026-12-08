type Pt = [number, number]

const RAYS = 9
const RINGS = [0.13, 0.38, 1.7]

function rand(min: number, max: number) {
  return min + Math.random() * (max - min)
}

function buildShards(w: number, h: number, c: Pt) {
  const span = Math.max(w, h)
  const angles = Array.from({ length: RAYS }, (_, i) => (i / RAYS) * Math.PI * 2 + rand(-0.22, 0.22))
  const ring = RINGS.map((r, k) =>
    angles.map((a) => {
      const len = r * span * (k === RINGS.length - 1 ? 1 : rand(0.75, 1.25))
      return [c[0] + Math.cos(a) * len, c[1] + Math.sin(a) * len] as Pt
    }),
  )

  const shards: Pt[][] = []
  for (let i = 0; i < RAYS; i++) {
    const j = (i + 1) % RAYS
    shards.push([c, ring[0][i], ring[0][j]])
    for (let k = 0; k < RINGS.length - 1; k++) {
      shards.push([ring[k][i], ring[k][j], ring[k + 1][j], ring[k + 1][i]])
    }
  }
  return { shards, ring }
}

function crackSvg(w: number, h: number, c: Pt, ring: Pt[][]) {
  const NS = "http://www.w3.org/2000/svg"
  const svg = document.createElementNS(NS, "svg")
  svg.setAttribute("viewBox", `0 0 ${w} ${h}`)
  svg.setAttribute("width", String(w))
  svg.setAttribute("height", String(h))
  Object.assign(svg.style, { position: "absolute", inset: "0", pointerEvents: "none", zIndex: "2" })

  const lines: string[] = []
  for (let i = 0; i < RAYS; i++) {
    lines.push(`M ${c[0]} ${c[1]} L ${ring[0][i][0]} ${ring[0][i][1]} L ${ring[1][i][0]} ${ring[1][i][1]} L ${ring[2][i][0]} ${ring[2][i][1]}`)
  }
  for (let k = 0; k < 2; k++) {
    lines.push(`M ${ring[k].map((p) => `${p[0]} ${p[1]}`).join(" L ")} Z`)
  }

  const paths: SVGPathElement[] = []
  for (const [stroke, width] of [
    ["rgba(16,19,27,0.35)", 2],
    ["rgba(255,255,255,0.95)", 1],
  ] as const) {
    for (const d of lines) {
      const p = document.createElementNS(NS, "path")
      p.setAttribute("d", d)
      p.setAttribute("fill", "none")
      p.setAttribute("stroke", stroke)
      p.setAttribute("stroke-width", String(width))
      p.setAttribute("stroke-linejoin", "round")
      p.setAttribute("pathLength", "1")
      p.style.strokeDasharray = "1"
      p.style.strokeDashoffset = "1"
      svg.appendChild(p)
      paths.push(p)
    }
  }

  const flash = document.createElementNS(NS, "circle")
  flash.setAttribute("cx", String(c[0]))
  flash.setAttribute("cy", String(c[1]))
  flash.setAttribute("r", "60")
  flash.setAttribute("fill", "rgba(255,255,255,0.9)")
  flash.style.transformOrigin = `${c[0]}px ${c[1]}px`
  svg.appendChild(flash)

  return { svg, paths, flash }
}

/**
 * Shatters `from` like glass to reveal `to` underneath.
 * Shards are clipped clones of `from`, so whatever is on screen breaks apart as-is.
 */
export function shatter(from: HTMLElement, to: HTMLElement, onDone: () => void) {
  const host = from.parentElement
  if (!host) {
    onDone()
    return () => {}
  }

  const w = from.offsetWidth
  const h = from.offsetHeight
  const c: Pt = [w * rand(0.56, 0.64), h * rand(0.4, 0.5)]
  const { shards, ring } = buildShards(w, h, c)
  const maxDist = Math.hypot(w, h)
  const anims: Animation[] = []

  const layer = document.createElement("div")
  layer.setAttribute("aria-hidden", "true")
  Object.assign(layer.style, {
    position: "absolute",
    inset: "0",
    zIndex: "15",
    pointerEvents: "none",
    perspective: "1400px",
    overflow: "hidden",
  })

  const template = from.cloneNode(true) as HTMLElement
  template.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"))
  template.removeAttribute("id")
  Object.assign(template.style, { position: "absolute", inset: "0", display: "block", zIndex: "auto", clipPath: "none" })

  for (const poly of shards) {
    const shard = document.createElement("div")
    const clip = `polygon(${poly.map(([x, y]) => `${x}px ${y}px`).join(",")})`
    const mx = poly.reduce((s, p) => s + p[0], 0) / poly.length
    const my = poly.reduce((s, p) => s + p[1], 0) / poly.length
    Object.assign(shard.style, {
      position: "absolute",
      inset: "0",
      clipPath: clip,
      transformOrigin: `${mx}px ${my}px`,
      willChange: "transform, opacity",
    })
    shard.appendChild(template.cloneNode(true))

    const sheen = document.createElement("div")
    Object.assign(sheen.style, {
      position: "absolute",
      inset: "0",
      background: `linear-gradient(${rand(100, 160)}deg, rgba(255,255,255,0) 30%, rgba(255,255,255,0.35) 50%, rgba(255,255,255,0) 70%)`,
      opacity: "0",
    })
    shard.appendChild(sheen)
    layer.appendChild(shard)

    const dx = mx - c[0]
    const dy = my - c[1]
    const dist = Math.hypot(dx, dy) || 1
    const nx = dx / dist
    const ny = dy / dist
    const push = rand(90, 240)
    const fall = rand(320, 720)
    const delay = 240 + (dist / maxDist) * 260 + rand(0, 90)

    anims.push(
      shard.animate(
        [
          { transform: "none", opacity: 1 },
          { transform: `translate3d(${nx * 10}px, ${ny * 10}px, 0)`, opacity: 1, offset: 0.12 },
          {
            transform: `translate3d(${nx * push}px, ${ny * push + fall}px, ${rand(-160, 120)}px) rotateX(${rand(-70, 70)}deg) rotateY(${rand(-70, 70)}deg) rotate(${rand(-45, 45)}deg) scale(${rand(0.8, 0.95)})`,
            opacity: 0,
          },
        ],
        { duration: rand(950, 1350), delay, easing: "cubic-bezier(.45,0,.85,.5)", fill: "both" },
      ),
      sheen.animate([{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 0 }], {
        duration: 900,
        delay,
        fill: "both",
      }),
    )
  }

  const { svg, paths, flash } = crackSvg(w, h, c, ring)
  layer.appendChild(svg)
  paths.forEach((p, i) =>
    anims.push(
      p.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], {
        duration: 220,
        delay: (i % (RAYS + 2)) * 8,
        easing: "cubic-bezier(.2,.8,.2,1)",
        fill: "both",
      }),
    ),
  )
  anims.push(
    flash.animate(
      [
        { transform: "scale(0.2)", opacity: 1 },
        { transform: "scale(2.4)", opacity: 0 },
      ],
      { duration: 420, easing: "ease-out", fill: "both" },
    ),
    svg.animate([{ opacity: 1 }, { opacity: 1, offset: 0.5 }, { opacity: 0 }], { duration: 640, fill: "both" }),
    to.animate(
      [
        { transform: "scale(1.06)", filter: "blur(6px)" },
        { transform: "scale(1)", filter: "blur(0px)" },
      ],
      { duration: 1200, delay: 220, easing: "cubic-bezier(.16,1,.3,1)", fill: "both" },
    ),
  )

  host.appendChild(layer)
  from.style.visibility = "hidden"

  let finished = false
  const total = Math.max(...anims.map((a) => {
    const t = a.effect?.getComputedTiming()
    return Number(t?.endTime ?? 0)
  }))
  const timer = window.setTimeout(() => {
    finished = true
    cleanup()
    onDone()
  }, total + 30)

  function cleanup() {
    window.clearTimeout(timer)
    anims.forEach((a) => a.cancel())
    layer.remove()
    from.style.visibility = ""
  }

  return () => {
    if (!finished) cleanup()
  }
}
