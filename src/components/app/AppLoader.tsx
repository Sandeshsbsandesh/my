import { cn } from "../../lib/cn"

type Props = {
  label?: string
  className?: string
  size?: "sm" | "md"
}

/** Soft branded loader for workspace / CRM panels. */
export function AppLoader({ label = "Loading…", className, size = "md" }: Props) {
  const compact = size === "sm"

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center",
        compact ? "gap-2.5 py-6" : "gap-3.5 py-10",
        className,
      )}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className={cn("app-loader", compact ? "app-loader--sm" : null)} aria-hidden="true">
        <span className="app-loader__ring" />
        <span className="app-loader__core" />
        <span className="app-loader__spark" />
      </div>
      {label ? (
        <p className={cn("font-medium text-[color:var(--app-muted)]", compact ? "text-[11px]" : "text-[12px]")}>
          {label}
        </p>
      ) : (
        <span className="sr-only">Loading</span>
      )}
    </div>
  )
}
