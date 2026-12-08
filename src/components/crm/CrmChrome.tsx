import type { ReactNode } from "react"
import { cn } from "../../lib/cn"

export function CrmStage({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("space-y-3", className)}>{children}</div>
}

/** Panel styled like Workspace AppCard — follows shell light/dark theme. */
export function CrmPanel({
  children,
  className,
  tint = "dark",
  delay = 0,
}: {
  children: ReactNode
  className?: string
  tint?: "light" | "dark" | "glass"
  delay?: number
}) {
  void delay
  return (
    <div
      className={cn(
        "rounded-[1.25rem] p-4",
        tint === "dark" && "bg-[var(--app-card)] text-[var(--app-ink)]",
        tint === "glass" &&
          "border border-[color:var(--app-border)] bg-[var(--app-soft)] text-[var(--app-ink)] backdrop-blur",
        tint === "light" && "bg-[#f3efe4] text-[#1c1f2a]",
        className,
      )}
    >
      {children}
    </div>
  )
}
