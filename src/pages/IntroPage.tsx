import { Link } from "react-router-dom"
import { SiteIntro } from "../components/SiteIntro"
import { Seo } from "../components/Seo"

/** Temporary preview route for the pendulum intro — always plays. */
export function IntroPage() {
  return (
    <>
      <Seo
        title="Intro preview | Zebriyo"
        description="Temporary route to preview the homepage intro animation."
        path="/intro"
        index={false}
      />
      <div className="relative min-h-[100svh] bg-[#EC6A44]">
        <SiteIntro preview onHero={() => undefined} onDone={() => undefined} />
        <div className="pointer-events-none fixed bottom-5 left-5 z-[80]">
          <Link
            to="/"
            className="pointer-events-auto inline-flex h-10 items-center rounded-full bg-[#FFF6EE] px-4 text-[12px] font-medium uppercase tracking-[0.12em] text-[#22130E]"
          >
            Home
          </Link>
        </div>
      </div>
    </>
  )
}
