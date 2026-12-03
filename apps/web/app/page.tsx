"use client";

import { useState, useSyncExternalStore } from "react";
import { useRoom } from "@/lib/useRoom";
import { useTransfers } from "@/lib/useTransfers";
import { usePageInput } from "@/lib/usePageInput";
import { getIdentity, renameIdentity, subscribeIdentity, type Identity } from "@/lib/identity";
import { canReceiveSize, shouldStreamToDisk } from "@/lib/saveFile";
import { useI18n } from "@/lib/i18n/context";
import Logo from "@/components/Logo";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import PeerList from "@/components/PeerList";
import DropZone from "@/components/DropZone";
import IncomingTransferDialog from "@/components/IncomingTransferDialog";
import TransferProgress from "@/components/TransferProgress";
import TextSharePanel, { type StagedText } from "@/components/TextSharePanel";
import ReceivedTexts from "@/components/ReceivedTexts";
import Faq from "@/components/Faq";
import SendPanel, { type SendTab } from "@/components/SendPanel";
import DeviceName from "@/components/DeviceName";
import ConnectionStatus from "@/components/ConnectionStatus";
import PrivateRoomPanel from "@/components/PrivateRoomPanel";
import { generateRoomCode, getRoomCode, setRoomCode, subscribeRoomCode } from "@/lib/privateRoom";

function getServerIdentitySnapshot(): Identity | null {
  return null;
}

function getServerRoomCodeSnapshot(): string | null {
  return null;
}

export default function Page() {
  // sessionStorage isn't available during SSR, so the server snapshot is
  // null and the real identity appears once the client takes over.
  const identity = useSyncExternalStore(subscribeIdentity, getIdentity, getServerIdentitySnapshot);
  const { t } = useI18n();

  // The private room code lives in the URL fragment; null means the shared
  // room of this network.
  const roomCode = useSyncExternalStore(subscribeRoomCode, getRoomCode, getServerRoomCodeSnapshot);
  const room = useRoom(identity, roomCode);

  const [selectedConnectionId, setSelectedConnectionId] = useState<string | null>(null);
  const [sendTab, setSendTab] = useState<SendTab>("file");
  const [stagedText, setStagedText] = useState<StagedText | null>(null);

  // Derived rather than synced via an effect: if the selected peer left the
  // room, it simply won't be found here and every consumer below treats that
  // as "nothing selected" without a separate reset step.
  // With exactly one device around there is nothing to choose.
  const selectedPeer =
    room.peers.find((peer) => peer.connectionId === selectedConnectionId) ??
    (room.peers.length === 1 ? room.peers[0] : undefined);
  const effectiveSelectedConnectionId = selectedPeer?.connectionId ?? null;

  const transfers = useTransfers(
    room,
    selectedPeer ? { connectionId: selectedPeer.connectionId, displayName: selectedPeer.displayName } : null,
  );

  const pageDragging = usePageInput({
    onFiles: (files) => void transfers.sendFiles(files),
    onText: (text) => {
      setSendTab("text");
      setStagedText({ text, nonce: Date.now() });
    },
  });

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6 sm:py-10">
      <header className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Logo />
            <h1 className="text-2xl font-semibold">anydrop</h1>
          </div>
          <LanguageSwitcher />
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-black/60 dark:text-white/60">
          <DeviceName name={identity?.displayName ?? null} onRename={renameIdentity} />
          {identity && <ConnectionStatus status={room.status} />}
        </div>
      </header>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium text-black/60 dark:text-white/60">
          {roomCode ? t.sectionPeersPrivate : t.sectionPeers}
        </h2>
        <PeerList
          peers={room.peers}
          selectedConnectionId={effectiveSelectedConnectionId}
          onSelect={setSelectedConnectionId}
          privateRoom={roomCode !== null}
        />
        <p className="text-xs text-black/40 dark:text-white/40">{roomCode ? t.peersNoticePrivate : t.peersNotice}</p>
      </section>

      <PrivateRoomPanel
        roomCode={roomCode}
        onCreate={() => setRoomCode(generateRoomCode())}
        onJoin={setRoomCode}
        onLeave={() => setRoomCode(null)}
      />

      <SendPanel
        peerName={selectedPeer?.displayName ?? null}
        tab={sendTab}
        onTabChange={setSendTab}
        fileTab={<DropZone disabled={!effectiveSelectedConnectionId} dragging={pageDragging} onFiles={transfers.sendFiles} />}
        textTab={<TextSharePanel disabled={!effectiveSelectedConnectionId} staged={stagedText} onSend={transfers.sendText} />}
      />

      <ReceivedTexts texts={transfers.receivedTexts} onDelete={transfers.deleteText} />

      {transfers.transferList.length > 0 && (
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-black/60 dark:text-white/60">{t.sectionTransfers}</h2>
            {transfers.hasFinishedTransfers && (
              <button
                onClick={transfers.clearFinished}
                className="min-h-9 px-2 text-sm text-blue-600 hover:underline dark:text-blue-400"
              >
                {t.transfersClear}
              </button>
            )}
          </div>
          <TransferProgress transfers={transfers.transferList} onCancel={transfers.cancelTransfer} />
        </section>
      )}

      <Faq />

      {pageDragging && (
        <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center border-4 border-dashed border-blue-500/60 bg-blue-500/10">
          <p className="rounded-xl bg-background px-4 py-2 text-sm font-medium shadow-lg">
            {selectedPeer ? t.dropOverlay(selectedPeer.displayName) : t.dropDisabled}
          </p>
        </div>
      )}

      <IncomingTransferDialog
        offers={transfers.incomingOffers}
        peers={room.peers}
        canReceive={(offer) => canReceiveSize(offer.size)}
        canBatch={(offer) => !shouldStreamToDisk(offer.size)}
        onAccept={transfers.acceptOffer}
        onReject={transfers.rejectOffer}
        onAcceptAll={transfers.acceptAll}
        onRejectAll={transfers.rejectAll}
      />
    </div>
  );
}
