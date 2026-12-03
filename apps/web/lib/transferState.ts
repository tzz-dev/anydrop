import type { TransferView } from "@/components/TransferProgress";

export type TransferMap = Record<string, TransferView>;

// Applies a patch to one transfer, leaving the map untouched when the transfer
// is unknown. Progress patches (bytesDone) also stamp times so the UI can show
// speed and time left.
export function updateTransfer(transfers: TransferMap, transferId: string, patch: Partial<TransferView>): TransferMap {
  const existing = transfers[transferId];
  if (!existing) return transfers;
  const now = Date.now();
  const timing = patch.bytesDone !== undefined ? { updatedAt: now, startedAt: existing.startedAt ?? now } : {};
  return { ...transfers, [transferId]: { ...existing, ...patch, ...timing } };
}

// A transfer is still running while it awaits acceptance or moves bytes.
export function isActiveTransfer(transfer: TransferView): boolean {
  return transfer.status === "awaiting-accept" || transfer.status === "in-progress";
}
