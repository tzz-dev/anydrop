import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "soft" | "ghost" | "danger";
type Size = "md" | "sm" | "icon";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-accent text-on-accent hover:bg-accent-strong",
  secondary: "border border-line bg-surface text-ink hover:border-accent",
  soft: "text-accent hover:bg-accent-soft",
  ghost: "text-muted hover:bg-soft hover:text-ink",
  danger: "text-bad hover:bg-bad-soft",
};

const SIZES: Record<Size, string> = {
  md: "min-h-11 rounded-control px-4",
  sm: "min-h-9 rounded-lg px-3",
  icon: "size-9 rounded-lg",
};

export default function Button({
  variant = "secondary",
  size = "md",
  className,
  type = "button",
  ...props
}: ComponentProps<"button"> & { variant?: Variant; size?: Size }) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-2 text-sm font-medium transition outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-40",
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...props}
    />
  );
}
