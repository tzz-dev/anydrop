"use client";

import type { PeerInfo } from "@anydrop/protocol";
import { useI18n } from "@/lib/i18n/context";
import { cn } from "@/lib/cn";
import DeviceAvatar from "./DeviceAvatar";

export default function PeerList({
  peers,
  selectedConnectionId,
  onSelect,
  privateRoom = false,
}: {
  peers: PeerInfo[];
  selectedConnectionId: string | null;
  onSelect: (connectionId: string) => void;
  privateRoom?: boolean;
}) {
  const { t } = useI18n();

  if (peers.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-1 rounded-card border border-dashed border-line bg-surface p-10 text-center text-sm text-muted">
        <p>{privateRoom ? t.peersEmptyPrivateTitle : t.peersEmptyTitle}</p>
        <p>{privateRoom ? t.peersEmptyPrivateHint : t.peersEmptyHint}</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {peers.map((peer) => (
        <button
          key={peer.connectionId}
          aria-pressed={selectedConnectionId === peer.connectionId}
          onClick={() => onSelect(peer.connectionId)}
          className={cn(
            "flex flex-col items-center gap-2 rounded-card border p-4 outline-none transition focus-visible:ring-2 focus-visible:ring-accent",
            selectedConnectionId === peer.connectionId
              ? "border-accent bg-accent-soft shadow-card"
              : "border-line bg-surface hover:border-accent/50",
          )}
        >
          <DeviceAvatar id={peer.peerId} name={peer.displayName} />
          <span className="text-sm font-medium">{peer.displayName}</span>
        </button>
      ))}
    </div>
  );
}
