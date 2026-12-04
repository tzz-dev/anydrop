"use client";

import { useRef } from "react";
import { useI18n } from "@/lib/i18n/context";
import { cn } from "@/lib/cn";

// Dropping and pasting are handled for the whole page (see page.tsx); this
// zone shows the state and offers click / keyboard selection.
export default function DropZone({
  disabled,
  dragging,
  onFiles,
}: {
  disabled: boolean;
  dragging: boolean;
  onFiles: (files: File[]) => void;
}) {
  const { t } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div
      onClick={() => !disabled && inputRef.current?.click()}
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-disabled={disabled}
      onKeyDown={(event) => {
        if (disabled || event.target !== event.currentTarget) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          inputRef.current?.click();
        }
      }}
      className={cn(
        "flex cursor-pointer items-center justify-center gap-3 rounded-2xl border-[1.5px] border-dashed p-3 text-center outline-none transition focus-visible:ring-2 focus-visible:ring-accent lg:flex-col lg:gap-2 lg:p-6",
        disabled
          ? "cursor-not-allowed border-line text-muted/60"
          : dragging
            ? "border-accent bg-accent-soft"
            : "border-accent/40 bg-accent-soft/50 hover:border-accent hover:bg-accent-soft",
      )}
    >
      <input
        ref={inputRef}
        type="file"
        multiple
        className="hidden"
        disabled={disabled}
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          if (files.length > 0) onFiles(files);
          event.target.value = "";
        }}
      />
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={cn("size-6 shrink-0", !disabled && "text-accent")}
      >
        <path d="M12 16V4M7 9l5-5 5 5M5 20h14" />
      </svg>
      <p className="text-sm font-medium">
        {disabled ? t.dropDisabled : t.dropIdle}
      </p>
    </div>
  );
}
