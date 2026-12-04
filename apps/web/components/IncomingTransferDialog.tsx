"use client";

import { useEffect, useRef } from "react";
import type { PeerInfo } from "@anydrop/protocol";
import { useI18n } from "@/lib/i18n/context";
import DeviceAvatar from "./DeviceAvatar";
import { formatBytes } from "@/lib/format";
import { MAX_IN_MEMORY_BYTES } from "@/lib/saveFile";
import Button from "./ui/Button";

export interface IncomingOffer {
  connectionId: string;
  transferId: string;
  name: string;
  size: number;
  mime: string;
}

export default function IncomingTransferDialog({
  offers,
  peers,
  canReceive,
  canBatch,
  onAccept,
  onReject,
  onAcceptAll,
  onRejectAll,
}: {
  offers: IncomingOffer[];
  peers: PeerInfo[];
  // Whether this browser is able to receive the offered file at all.
  canReceive: (offer: IncomingOffer) => boolean;
  // Whether an offer can be accepted without its own save dialog (a file
  // streamed to disk needs one click of its own).
  canBatch: (offer: IncomingOffer) => boolean;
  onAccept: (offer: IncomingOffer) => void;
  onReject: (offer: IncomingOffer) => void;
  onAcceptAll: (offers: IncomingOffer[]) => void;
  onRejectAll: (offers: IncomingOffer[]) => void;
}) {
  const { t } = useI18n();
  const dialogRef = useRef<HTMLDivElement>(null);
  const rejectRef = useRef<HTMLButtonElement>(null);

  const offer = offers[0];
  const transferId = offer?.transferId;

  // Move focus into the dialog whenever a new offer is shown. The safe
  // choice (decline) gets the initial focus so a stray Enter can't accept.
  useEffect(() => {
    if (transferId) rejectRef.current?.focus();
  }, [transferId]);

  if (!offer) return null;
  const sender = peers.find((peer) => peer.connectionId === offer.connectionId);
  const senderName = sender?.displayName ?? t.unknownDevice;
  const receivable = canReceive(offer);
  const batchable = offers.filter((item) => canReceive(item) && canBatch(item));
  const showBatch = offers.length > 1;

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      onReject(offer);
      return;
    }
    // Minimal focus trap: keep Tab inside the dialog.
    if (event.key === "Tab") {
      const focusable = dialogRef.current?.querySelectorAll<HTMLElement>("button");
      if (!focusable || focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="incoming-dialog-title"
        aria-describedby="incoming-dialog-file"
        onKeyDown={handleKeyDown}
        className="w-full max-w-sm rounded-card border border-line bg-surface p-6 shadow-card"
      >
        <div className="flex items-center gap-3">
          <DeviceAvatar id={sender?.peerId ?? offer.connectionId} name={senderName} />
          <div>
            <p id="incoming-dialog-title" className="font-semibold">
              {t.incomingWantsToSend(senderName)}
            </p>
            <p id="incoming-dialog-file" className="text-sm text-muted">
              {offer.name} · {formatBytes(offer.size)}
            </p>
          </div>
        </div>
        {showBatch && (
          <p className="mt-3 text-xs text-muted">{t.incomingQueued(offers.length - 1)}</p>
        )}
        {!receivable && (
          <p role="alert" className="mt-4 text-sm text-bad">
            {t.incomingTooLarge(formatBytes(MAX_IN_MEMORY_BYTES))}
          </p>
        )}
        {showBatch && (
          <div className="mt-4 flex flex-wrap justify-end gap-3 border-t border-line pt-4">
            <Button variant="ghost" onClick={() => onRejectAll(offers)}>
              {t.incomingRejectAll(offers.length)}
            </Button>
            {batchable.length > 1 && (
              <Button variant="soft" onClick={() => onAcceptAll(batchable)}>
                {t.incomingAcceptAll(batchable.length)}
              </Button>
            )}
          </div>
        )}
        <div className="mt-6 flex justify-end gap-3">
          <Button ref={rejectRef} variant="ghost" onClick={() => onReject(offer)}>
            {t.incomingReject}
          </Button>
          <Button variant="primary" onClick={() => onAccept(offer)} disabled={!receivable}>
            {t.incomingAccept}
          </Button>
        </div>
      </div>
    </div>
  );
}
