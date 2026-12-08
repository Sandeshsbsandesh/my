import type { ReactNode } from "react"
import { cn } from "../lib/cn"
import { MaskHeading, Reveal } from "./motion"

/** Shared section header so every homepage block lines up the same way. */
export function SectionHead({
  kicker,
  title,
  lede,
  aside,
  tone = "ink",
  className,
  titleClassName,
  wide = false,
}: {
  kicker: string
  title: ReactNode
  lede?: ReactNode
  aside?: ReactNode
  tone?: "ink" | "paper"
  className?: string
  titleClassName?: string
  wide?: boolean
}) {
  const paper = tone === "paper"
  return (
    <div className={cn("flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-10", className)}>
      <Reveal className={wide ? "max-w-none" : "max-w-2xl"}>
        <p
          className={cn(
            "flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em]",
            paper ? "text-paper/55" : "text-muted",
          )}
        >
          <span className="size-1.5 rounded-full bg-accent" aria-hidden />
          {kicker}
        </p>
        <MaskHeading
          className={cn(
            "mt-3 font-serif text-[clamp(2rem,4.4vw,3.25rem)] leading-[1] tracking-[-0.03em]",
            paper ? "text-paper" : "text-ink",
            titleClassName,
          )}
        >
          {title}
        </MaskHeading>
        {lede ? (
          <p className={cn("mt-4 max-w-[52ch] text-sm leading-relaxed sm:text-base", paper ? "text-paper/60" : "text-ink-soft")}>
            {lede}
          </p>
        ) : null}
      </Reveal>
      {aside ? <Reveal delay={0.08}>{aside}</Reveal> : null}
    </div>
  )
}
