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
import DeviceStage from "@/components/DeviceStage";
import DropZone from "@/components/DropZone";
import IncomingTransferDialog from "@/components/IncomingTransferDialog";
import TransferProgress from "@/components/TransferProgress";
import TextSharePanel, { type StagedText } from "@/components/TextSharePanel";
import ReceivedTexts from "@/components/ReceivedTexts";
import OpenElsewhere from "@/components/OpenElsewhere";
import Faq from "@/components/Faq";
import SendPanel from "@/components/SendPanel";
import DeviceName from "@/components/DeviceName";
import ConnectionStatus from "@/components/ConnectionStatus";
import PrivateRoomPanel from "@/components/PrivateRoomPanel";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Drawer from "@/components/ui/Drawer";
import { usePeerLinks } from "@/lib/peerLinks";
import { formatRoomCode, generateRoomCode, getRoomCode, setRoomCode, subscribeRoomCode } from "@/lib/privateRoom";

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
  const [stagedText, setStagedText] = useState<StagedText | null>(null);
  const [drawer, setDrawer] = useState<"room" | "faq" | null>(null);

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
      setStagedText({ text, nonce: Date.now() });
    },
  });

  const links = usePeerLinks(transfers.transferList);
  const hasActivity = transfers.transferList.length > 0 || transfers.receivedTexts.length > 0;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-6 pb-80 sm:px-6 sm:py-8 lg:pb-8">
      <header className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Logo />
            <h1 className="text-2xl font-semibold">anydrop</h1>
          </div>
          <div className="flex items-center gap-1.5">
            <Button
              variant={roomCode ? "soft" : "secondary"}
              size="sm"
              aria-label={t.privateTitle}
              onClick={() => setDrawer("room")}
              className={roomCode ? "bg-accent-soft font-mono" : undefined}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="size-4" aria-hidden="true">
                <rect x="4" y="11" width="16" height="10" rx="2" />
                <path d="M8 11V7a4 4 0 0 1 8 0v4" />
              </svg>
              {roomCode ? formatRoomCode(roomCode) : <span className="hidden sm:inline">{t.privateTitle}</span>}
            </Button>
            <Button variant="secondary" size="icon" aria-label={t.faqTitle} title={t.faqTitle} onClick={() => setDrawer("faq")}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="size-[18px]" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01" />
              </svg>
            </Button>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm text-muted">
          <DeviceName name={identity?.displayName ?? null} onRename={renameIdentity} />
          <LanguageSwitcher />
        </div>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <Card aria-labelledby="stage-heading" className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <h2 id="stage-heading" className="text-base font-semibold">
                {roomCode ? t.sectionPeersPrivate : t.sectionPeers}
              </h2>
              {identity && <ConnectionStatus status={room.status} />}
            </div>
            <p className="text-xs text-muted">{roomCode ? t.peersNoticePrivate : t.peersNotice}</p>
            <DeviceStage
              peers={room.peers}
              links={links}
              selectedConnectionId={effectiveSelectedConnectionId}
              myName={identity?.displayName ?? null}
              myPeerId={identity?.peerId ?? null}
              privateRoom={roomCode !== null}
              onSelect={setSelectedConnectionId}
            />
            {identity && roomCode === null && <OpenElsewhere />}
          </Card>

          {hasActivity && (
            <section aria-labelledby="activity-heading" className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 id="activity-heading" className="text-base font-semibold">
                  {t.sectionActivity}
                </h2>
                {transfers.hasFinishedTransfers && (
                  <Button variant="soft" size="sm" onClick={transfers.clearFinished}>
                    {t.transfersClear}
                  </Button>
                )}
              </div>
              <TransferProgress transfers={transfers.transferList} onCancel={transfers.cancelTransfer} />
              <ReceivedTexts texts={transfers.receivedTexts} onDelete={transfers.deleteText} />
            </section>
          )}
        </div>

        <SendPanel
          peer={selectedPeer ?? null}
          fileZone={<DropZone disabled={!effectiveSelectedConnectionId} dragging={pageDragging} onFiles={transfers.sendFiles} />}
          textBox={<TextSharePanel disabled={!effectiveSelectedConnectionId} staged={stagedText} onSend={transfers.sendText} />}
        />
      </div>

      <footer className="mt-auto flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-t border-line pt-4 text-sm text-muted">
        <p>
          <span translate="no">© anydrop</span> · {t.footerNote}
        </p>
        <button
          type="button"
          onClick={() => setDrawer("faq")}
          className="min-h-9 rounded-lg outline-none transition hover:text-accent focus-visible:ring-2 focus-visible:ring-accent"
        >
          {t.faqTitle}
        </button>
      </footer>

      {/* An incoming offer is modal too, so side panels step aside while one is waiting. */}
      <Drawer open={drawer === "room" && transfers.incomingOffers.length === 0} onClose={() => setDrawer(null)} title={t.privateTitle}>
        <PrivateRoomPanel
          roomCode={roomCode}
          onCreate={() => setRoomCode(generateRoomCode())}
          onJoin={(code) => {
            setRoomCode(code);
            setDrawer(null);
          }}
          onLeave={() => {
            setRoomCode(null);
            setDrawer(null);
          }}
        />
      </Drawer>
      <Drawer open={drawer === "faq" && transfers.incomingOffers.length === 0} onClose={() => setDrawer(null)} title={t.faqTitle}>
        <Faq />
      </Drawer>

      {pageDragging && (
        <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center border-4 border-dashed border-accent/60 bg-accent-soft/60">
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
