import { useCallback, useEffect, useRef, useState } from "react"
import { useReducedMotion } from "framer-motion"
import { SiteIntro } from "../components/SiteIntro"
import { Seo } from "../components/Seo"
import { homeJsonLd, HOME_DESCRIPTION, HOME_TITLE } from "../data/seo"
import { Contact } from "../sections/Contact"
import { Faq } from "../sections/Faq"
import { Hero } from "../sections/Hero"
import { HowItWorks } from "../sections/HowItWorks"
import { NightShift } from "../sections/NightShift"
import { Pricing } from "../sections/Pricing"
import { Products } from "../sections/Products"
import { Testimonials } from "../sections/Testimonials"
import { Websites } from "../sections/Websites"

const INTRO_KEY = "zebriyo.intro.seen"

function embedIntro() {
  if (typeof window === "undefined") return false
  return new URLSearchParams(window.location.search).get("intro") === "1"
}

function introAlreadySeen() {
  try {
    return sessionStorage.getItem(INTRO_KEY) === "1"
  } catch {
    return false
  }
}

function skipHomeIntro() {
  if (typeof window === "undefined") return true
  if (embedIntro()) return true
  if (window.location.hash.length > 1) return true
  return introAlreadySeen()
}

export function HomePage() {
  const jsonLd = homeJsonLd()
  const reduce = useReducedMotion()
  const embedded = useRef(embedIntro()).current
  const skipIntro = useRef(skipHomeIntro()).current
  const [armed, setArmed] = useState(skipIntro)
  const [showIntro, setShowIntro] = useState(!skipIntro)

  const startHero = useCallback(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" })
    setArmed(true)
  }, [])
  const finishIntro = useCallback(() => {
    try {
      sessionStorage.setItem(INTRO_KEY, "1")
    } catch {
      // Private mode still skips a replay for this visit via state.
    }
    window.scrollTo({ top: 0, left: 0, behavior: "auto" })
    setShowIntro(false)
  }, [])

  useEffect(() => {
    if (!skipIntro) return
    try {
      sessionStorage.setItem(INTRO_KEY, "1")
    } catch {
      // Ignore private-mode storage failures.
    }
  }, [skipIntro])

  useEffect(() => {
    if (!reduce) return
    setArmed(true)
    setShowIntro(false)
  }, [reduce])

  return (
    <>
      <Seo title={HOME_TITLE} description={HOME_DESCRIPTION} path="/" jsonLd={jsonLd} />
      <Hero hold={!embedded && !armed} embed={embedded} />
      {showIntro && !reduce ? <SiteIntro onHero={startHero} onDone={finishIntro} /> : null}
      <p className="sr-only">
        Zebriyo is a digital products company in Bengaluru. Products and services: AI Sales Agent for
        WhatsApp and lead follow-ups, Digital Marketing including Meta and Google Ads, Custom Software
        development, and done-for-you Websites with a 24-hour preview and care from ₹1,999 per month.
      </p>
      <Products />
      <NightShift />
      <Websites />
      <HowItWorks />
      <Testimonials />
      <Pricing />
      <Faq />
      <Contact />
    </>
  )
}
