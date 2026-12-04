import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

const BASE =
  "rounded-control border border-line bg-surface px-3 text-sm text-ink outline-none transition placeholder:text-muted focus:border-accent disabled:opacity-50";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(BASE, "min-h-11", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn(BASE, "min-h-12 py-2", className)} {...props} />;
}
