"use client";

import type { PeerInfo } from "@anydrop/protocol";
import { useI18n } from "@/lib/i18n/context";
import { cn } from "@/lib/cn";
import DeviceAvatar from "./DeviceAvatar";

// The composer for the selected device. Beside the stage on large screens it
// sticks to the top; on phones it docks to the bottom edge so the thumb can
// reach it.
export default function SendPanel({
  peer,
  fileZone,
  textBox,
}: {
  peer: PeerInfo | null;
  fileZone: React.ReactNode;
  textBox: React.ReactNode;
}) {
  const { t } = useI18n();

  return (
    <aside
      aria-label={t.sectionSend}
      className={cn(
        "fixed inset-x-0 bottom-0 z-20 flex flex-col gap-2 rounded-t-card border-t border-line bg-surface px-4 pt-3 shadow-card",
        "pb-[calc(0.75rem+env(safe-area-inset-bottom))]",
        "lg:sticky lg:inset-x-auto lg:bottom-auto lg:top-4 lg:gap-3 lg:rounded-card lg:border lg:p-5",
      )}
    >
      <div
        className={cn(
          "flex min-h-12 items-center gap-3 rounded-2xl border px-3 py-1.5 lg:min-h-14",
          peer ? "border-accent bg-accent-soft" : "border-line bg-soft",
        )}
      >
        {peer && <DeviceAvatar id={peer.peerId} name={peer.displayName} size="sm" />}
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{peer ? t.sendTo(peer.displayName) : t.sendNoTarget}</p>
          {!peer && <p className="truncate text-xs text-muted">{t.sendNoTargetHint}</p>}
        </div>
      </div>
      {fileZone}
      {textBox}
    </aside>
  );
}
