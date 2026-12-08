import { useEffect } from "react"
import { useReducedMotion } from "framer-motion"
import Lenis from "lenis"

let lenis: Lenis | null = null

const HEADER_OFFSET = -80

/** Pause Lenis so a custom section can own the first wheel / swipe. */
export function stopSmoothScroll() {
  lenis?.stop()
}

export function startSmoothScroll() {
  if (typeof document !== "undefined" && document.body.classList.contains("site-intro-on")) return
  lenis?.start()
}

export function pinScrollTop() {
  lenis?.scrollTo(0, { immediate: true })
  window.scrollTo({ top: 0, left: 0, behavior: "auto" })
}

export function scrollPage(target: number | HTMLElement, immediate = false, offset = 0) {
  const current = lenis?.scroll ?? window.scrollY
  const top =
    typeof target === "number" ? target : target.getBoundingClientRect().top + current + offset
  const y = Math.max(0, top)
  if (lenis) {
    lenis.scrollTo(y, { immediate, duration: immediate ? 0 : 0.85 })
    return
  }
  window.scrollTo({ top: y, behavior: immediate ? "auto" : "smooth" })
}

export function scrollToId(id: string, immediate = false) {
  const el = document.getElementById(id)
  if (!el) return false
  scrollPage(el, immediate, HEADER_OFFSET)
  return true
}

const FOLLOW_MS = 2500

export function scrollToHash(hash: string) {
  const id = hash.slice(hash.indexOf("#") + 1)
  if (!id) return () => {}

  // Hash links must override any temporary hero scroll lock
  startSmoothScroll()

  let active = true
  const jump = () => {
    if (!active) return
    if (!document.getElementById(id)) return
    scrollToId(id, true)
  }

  // Sections above the target keep growing as images and fonts load; re-align until the user scrolls.
  const observer = new ResizeObserver(jump)
  const stop = () => {
    if (!active) return
    active = false
    observer.disconnect()
    window.cancelAnimationFrame(frame)
    window.clearTimeout(timer)
    window.removeEventListener("wheel", stop)
    window.removeEventListener("touchstart", stop)
    window.removeEventListener("keydown", stop)
  }

  jump()
  const frame = window.requestAnimationFrame(jump)
  observer.observe(document.body)
  const timer = window.setTimeout(stop, FOLLOW_MS)
  window.addEventListener("wheel", stop, { passive: true })
  window.addEventListener("touchstart", stop, { passive: true })
  window.addEventListener("keydown", stop)
  return stop
}

export function SmoothScroll() {
  const reduce = useReducedMotion()

  useEffect(() => {
    if (reduce) return
    const next = new Lenis({
      autoRaf: true,
      anchors: false,
      duration: 1.15,
      smoothWheel: true,
      stopInertiaOnNavigate: true,
    })
    lenis = next

    const sync = () => {
      if (document.body.classList.contains("site-intro-on")) next.stop()
      else next.start()
    }
    sync()
    const observer = new MutationObserver(sync)
    observer.observe(document.body, { attributes: true, attributeFilter: ["class"] })

    return () => {
      observer.disconnect()
      next.destroy()
      if (lenis === next) lenis = null
    }
  }, [reduce])

  return null
}
