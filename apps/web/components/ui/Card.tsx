import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

type Tone = "default" | "accent";

// A surface that sets content apart from the page background.
export default function Card({
  tone = "default",
  padded = true,
  className,
  ...props
}: ComponentProps<"section"> & { tone?: Tone; padded?: boolean }) {
  return (
    <section
      className={cn(
        "rounded-card border shadow-card",
        tone === "accent" ? "border-accent/40 bg-accent-soft" : "border-line bg-surface",
        padded && "p-4 sm:p-5",
        className,
      )}
      {...props}
    />
  );
}
