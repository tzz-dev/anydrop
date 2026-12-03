"use client";

import { useEffect, useRef, useState } from "react";
import { PeerManager, type PeerManagerEvent } from "@/lib/webrtc/peerManager";
import type { FileSink } from "@/lib/webrtc/fileTransfer";
import { downloadBlob } from "@/lib/download";
import { randomId } from "@/lib/id";
import { canReceiveSize, pickFileSink, shouldStreamToDisk } from "@/lib/saveFile";
import { useI18n } from "@/lib/i18n/context";
import type { RoomHandle } from "@/lib/useRoom";
import { isActiveTransfer, updateTransfer, type TransferMap } from "@/lib/transferState";
import type { IncomingOffer } from "@/components/IncomingTransferDialog";
import type { TransferView } from "@/components/TransferProgress";
import type { ReceivedTextView } from "@/components/ReceivedTexts";

interface RawReceivedText {
  textId: string;
  // Resolved when the text arrives, so it survives the sender leaving.
  senderName: string | null;
  text: string;
}

const MAX_RECEIVED_TEXTS = 50;

export interface SendTarget {
  connectionId: string;
  displayName: string;
}

// Everything about moving files and text between devices: the WebRTC peer
// manager, incoming offers, running transfers and received texts. The page
// only renders what this returns.
export function useTransfers(room: RoomHandle, target: SendTarget | null) {
  const { t } = useI18n();

  // The PeerManager callback is created once, so it reads the roster via a ref.
  const peersRef = useRef(room.peers);
  useEffect(() => {
    peersRef.current = room.peers;
  }, [room.peers]);

  const [incomingOffers, setIncomingOffers] = useState<IncomingOffer[]>([]);
  const [transfers, setTransfers] = useState<TransferMap>({});
  const [rawTexts, setRawTexts] = useState<RawReceivedText[]>([]);

  function handlePeerManagerEvent(event: PeerManagerEvent) {
    switch (event.kind) {
      case "incoming-file-offer":
        setIncomingOffers((prev) => [
          ...prev,
          {
            connectionId: event.connectionId,
            transferId: event.transferId,
            name: event.name,
            size: event.size,
            mime: event.mime,
          },
        ]);
        break;

      case "incoming-text":
        setRawTexts((prev) =>
          [
            ...prev,
            {
              textId: event.textId,
              senderName: peersRef.current.find((peer) => peer.connectionId === event.connectionId)?.displayName ?? null,
              text: event.text,
            },
          ].slice(-MAX_RECEIVED_TEXTS),
        );
        break;

      case "send-progress":
        setTransfers((prev) => updateTransfer(prev, event.transferId, { bytesDone: event.sentBytes, status: "in-progress" }));
        break;

      case "receive-progress":
        setTransfers((prev) => updateTransfer(prev, event.transferId, { bytesDone: event.receivedBytes, status: "in-progress" }));
        break;

      case "transfer-complete":
        setTransfers((prev) => {
          const existing = prev[event.transferId];
          if (!existing) return prev;
          return updateTransfer(prev, event.transferId, { bytesDone: existing.size, status: "complete" });
        });
        if (event.direction === "receive" && event.blob) {
          downloadBlob(event.blob, event.name ?? "download");
        }
        break;

      case "transfer-rejected":
        setTransfers((prev) => updateTransfer(prev, event.transferId, { status: "rejected" }));
        break;

      case "transfer-canceled":
        setTransfers((prev) => updateTransfer(prev, event.transferId, { status: "canceled" }));
        // A sender withdrawing an offer we haven't answered yet must also
        // dismiss its dialog.
        setIncomingOffers((prev) => prev.filter((offer) => offer.transferId !== event.transferId));
        break;

      case "peer-gone":
        setIncomingOffers((prev) => prev.filter((offer) => offer.connectionId !== event.connectionId));
        break;

      case "transfer-error":
        setTransfers((prev) => updateTransfer(prev, event.transferId, { status: "error", error: event.message }));
        break;
    }
  }

  // Lazy useState initializer instead of a ref: it runs exactly once (even
  // under StrictMode's double-invoke, only one result is kept) without
  // touching a ref during render.
  const [peerManager] = useState(
    () =>
      new PeerManager(
        (msg) => room.send(msg),
        (event) => handlePeerManagerEvent(event),
      ),
  );

  // Close WebRTC connections (and fail their transfers) for peers that left.
  useEffect(() => {
    peerManager.syncPeers(room.peers.map((peer) => peer.connectionId));
  }, [room.peers, peerManager]);

  // Tear everything down when leaving the page.
  useEffect(() => () => peerManager.closeAll(), [peerManager]);

  useEffect(() => {
    return room.onMessage((msg) => peerManager.handleServerMessage(msg));
    // room.onMessage and peerManager are both stable for the component's
    // lifetime; `room` itself is a fresh object every render, so it's
    // intentionally left out of the dependency list.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room.onMessage, peerManager]);

  const sendFiles = async (files: File[]) => {
    if (!target) return;
    const { connectionId } = target;
    const peerName = target.displayName;

    await Promise.all(
      files.map(async (file) => {
        // Register the transfer before connecting so it shows up immediately
        // and can be marked failed if the peer never becomes reachable.
        const transferId = randomId();
        setTransfers((prev) => ({
          ...prev,
          [transferId]: {
            transferId,
            connectionId,
            name: file.name,
            peerName,
            size: file.size,
            direction: "send",
            bytesDone: 0,
            status: "awaiting-accept",
          },
        }));
        try {
          await peerManager.offerFile(connectionId, file, transferId);
        } catch (error) {
          console.warn("failed to offer file", error);
          setTransfers((prev) => updateTransfer(prev, transferId, { status: "error", error: String(error) }));
        }
      }),
    );
  };

  // Rejects on failure so the text panel can keep the draft and show an error.
  const sendText = async (text: string) => {
    if (!target) throw new Error("no peer selected");
    await peerManager.sendText(target.connectionId, text);
  };

  // Offers whose save dialog is currently open, so a second click can't open another.
  const acceptingRef = useRef(new Set<string>());

  const acceptOfferNow = async (offer: IncomingOffer) => {
    // Big files are streamed to a user-chosen file instead of buffered in
    // memory. The save dialog must open straight from this click, so it
    // happens before anything else; dismissing it keeps the offer pending.
    let sink: FileSink | undefined;
    if (shouldStreamToDisk(offer.size)) {
      try {
        sink = await pickFileSink(offer.name);
      } catch (error) {
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          console.warn("failed to open save dialog", error);
        }
        return;
      }
    }

    // The sender may have canceled or left while the save dialog was open.
    if (!peerManager.acceptFileOffer(offer.connectionId, offer.transferId, sink)) return;
    setIncomingOffers((prev) => prev.filter((item) => item.transferId !== offer.transferId));
    setTransfers((prev) => ({
      ...prev,
      [offer.transferId]: {
        transferId: offer.transferId,
        connectionId: offer.connectionId,
        name: offer.name,
        peerName: room.peers.find((peer) => peer.connectionId === offer.connectionId)?.displayName ?? t.unknownDevice,
        size: offer.size,
        direction: "receive",
        bytesDone: 0,
        status: "in-progress",
      },
    }));
  };

  const acceptOffer = async (offer: IncomingOffer) => {
    if (!canReceiveSize(offer.size) || acceptingRef.current.has(offer.transferId)) return;
    acceptingRef.current.add(offer.transferId);
    try {
      await acceptOfferNow(offer);
    } finally {
      acceptingRef.current.delete(offer.transferId);
    }
  };

  const rejectOffer = (offer: IncomingOffer) => {
    peerManager.rejectFileOffer(offer.connectionId, offer.transferId);
    setIncomingOffers((prev) => prev.filter((item) => item.transferId !== offer.transferId));
  };

  const acceptAll = (offers: IncomingOffer[]) => {
    for (const offer of offers) void acceptOffer(offer);
  };

  const rejectAll = (offers: IncomingOffer[]) => {
    for (const offer of offers) rejectOffer(offer);
  };

  const cancelTransfer = (transfer: TransferView) => {
    peerManager.cancelTransfer(transfer.connectionId, transfer.transferId);
  };

  const deleteText = (textId: string) => {
    setRawTexts((prev) => prev.filter((item) => item.textId !== textId));
  };

  const clearFinished = () => {
    setTransfers((prev) => Object.fromEntries(Object.entries(prev).filter(([, transfer]) => isActiveTransfer(transfer))));
  };

  const receivedTexts: ReceivedTextView[] = rawTexts.map((item) => ({
    textId: item.textId,
    senderName: item.senderName ?? t.unknownSender,
    text: item.text,
  }));

  // Object keys are UUID strings, so insertion order == creation order;
  // reverse for newest-first.
  const transferList = Object.values(transfers).reverse();
  const hasFinishedTransfers = transferList.some((transfer) => !isActiveTransfer(transfer));

  return {
    incomingOffers,
    transferList,
    hasFinishedTransfers,
    receivedTexts,
    sendFiles,
    sendText,
    acceptOffer,
    rejectOffer,
    acceptAll,
    rejectAll,
    cancelTransfer,
    deleteText,
    clearFinished,
  };
}
