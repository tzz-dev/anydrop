import { useEffect, useMemo, useRef, useState } from "react";
import type { TransferView } from "../components/TransferProgress";
import { isActiveTransfer } from "./transferState";

export type LinkState = "idle" | "wait" | "send" | "recv" | "done" | "fail";

export interface PeerLink {
  state: LinkState;
  /** 0-100, only meaningful while sending or receiving. */
  percent: number;
}

/** How long a finished or failed transfer stays visible on the device stage. */
export const LINGER_MS = 2500;

/**
 * Summarizes what is happening with each device for the stage: waiting for the
 * other side to accept, moving bytes in one direction, or just finished.
 * `list` is ordered newest first; transfers in `expired` no longer show their
 * finished/failed state.
 */
export function computePeerLinks(list: TransferView[], expired: ReadonlySet<string>): Record<string, PeerLink> {
  const links: Record<string, PeerLink> = {};
  const byPeer = new Map<string, TransferView[]>();
  for (const transfer of list) {
    const group = byPeer.get(transfer.connectionId);
    if (group) group.push(transfer);
    else byPeer.set(transfer.connectionId, [transfer]);
  }

  for (const [connectionId, group] of byPeer) {
    const moving = group.filter((transfer) => transfer.status === "in-progress");
    if (moving.length > 0) {
      const done = moving.reduce((sum, transfer) => sum + transfer.bytesDone, 0);
      const size = moving.reduce((sum, transfer) => sum + transfer.size, 0);
      const sending = moving.some((transfer) => transfer.direction === "send");
      links[connectionId] = {
        state: sending ? "send" : "recv",
        percent: size === 0 ? 0 : Math.min(100, Math.round((done / size) * 100)),
      };
      continue;
    }
    if (group.some(isActiveTransfer)) {
      links[connectionId] = { state: "wait", percent: 0 };
      continue;
    }
    const latest = group.find(
      (transfer) => !expired.has(transfer.transferId) && transfer.status !== "canceled",
    );
    if (latest) {
      links[connectionId] = {
        state: latest.status === "complete" ? "done" : "fail",
        percent: latest.status === "complete" ? 100 : 0,
      };
    }
  }
  return links;
}

export function usePeerLinks(list: TransferView[]): Record<string, PeerLink> {
  const [expired, setExpired] = useState<ReadonlySet<string>>(() => new Set());
  const scheduled = useRef(new Set<string>());
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());

  useEffect(() => {
    for (const transfer of list) {
      if (isActiveTransfer(transfer) || scheduled.current.has(transfer.transferId)) continue;
      scheduled.current.add(transfer.transferId);
      const timer = setTimeout(() => {
        timers.current.delete(timer);
        setExpired((previous) => new Set(previous).add(transfer.transferId));
      }, LINGER_MS);
      timers.current.add(timer);
    }
  }, [list]);

  useEffect(() => {
    const pending = timers.current;
    const seen = scheduled.current;
    return () => {
      pending.forEach(clearTimeout);
      pending.clear();
      seen.clear();
    };
  }, []);

  return useMemo(() => computePeerLinks(list, expired), [list, expired]);
}
