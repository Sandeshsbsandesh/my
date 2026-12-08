import { useCallback, useState } from "react"
import { Link } from "react-router-dom"
import { SiteIntro } from "../components/SiteIntro"
import { Seo } from "../components/Seo"
import { Hero } from "../sections/Hero"

const INTRO_KEY = "zebriyo.intro.seen"

/** Local preview: intro → scroll-up into hero (same mount — no remount). */
export function IntroPage() {
  const [armed, setArmed] = useState(false)
  const [showIntro, setShowIntro] = useState(true)

  const startHero = useCallback(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" })
    setArmed(true)
  }, [])

  const finishIntro = useCallback(() => {
    try {
      sessionStorage.setItem(INTRO_KEY, "1")
    } catch {
      // Private mode still finishes via state.
    }
    window.scrollTo({ top: 0, left: 0, behavior: "auto" })
    setShowIntro(false)
    // Update the address bar without remounting Hero via a route change.
    window.history.replaceState(null, "", "/")
  }, [])

  return (
    <>
      <Seo
        title="Intro preview | Zebriyo"
        description="Temporary route to preview the homepage intro animation."
        path="/intro"
        index={false}
      />
      <Hero hold={!armed} />
      {showIntro ? <SiteIntro onHero={startHero} onDone={finishIntro} /> : null}
      <div className="pointer-events-none fixed bottom-5 left-5 z-[80]">
        <Link
          to="/"
          className="pointer-events-auto inline-flex h-10 items-center rounded-full bg-[#FFF6EE] px-4 text-[12px] font-medium uppercase tracking-[0.12em] text-[#22130E]"
        >
          Home
        </Link>
      </div>
    </>
  )
}
