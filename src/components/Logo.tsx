import { cn } from "../lib/cn"
import { publicUrl } from "../lib/publicUrl"

export function Logo({
  size = "header",
  className,
}: {
  size?: "header" | "footer" | "mark"
  className?: string
}) {
  return (
    <img
      src={publicUrl("zebriyo-logo.png")}
      alt="Zebriyo"
      draggable={false}
      className={cn(
        size === "footer"
          ? "block h-12 w-auto sm:h-14"
          : size === "mark"
            ? "block size-10 object-cover object-left"
            : "block h-9 w-auto sm:h-10",
        className,
      )}
    />
  )
}
