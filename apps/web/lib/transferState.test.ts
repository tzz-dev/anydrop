import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TransferView } from "@/components/TransferProgress";
import { isActiveTransfer, updateTransfer } from "./transferState";

const base: TransferView = {
  transferId: "t1",
  connectionId: "c1",
  name: "a.bin",
  peerName: "Fox",
  size: 100,
  direction: "send",
  bytesDone: 0,
  status: "awaiting-accept",
};

describe("updateTransfer", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(1000);
  });
  afterEach(() => vi.useRealTimers());

  it("returns the same map for an unknown transfer", () => {
    const map = { t1: base };
    expect(updateTransfer(map, "nope", { status: "error" })).toBe(map);
  });

  it("stamps start and update times on progress, keeping the first start", () => {
    let map = updateTransfer({ t1: base }, "t1", { bytesDone: 10, status: "in-progress" });
    expect(map.t1).toMatchObject({ bytesDone: 10, startedAt: 1000, updatedAt: 1000 });
    vi.setSystemTime(2500);
    map = updateTransfer(map, "t1", { bytesDone: 60 });
    expect(map.t1).toMatchObject({ bytesDone: 60, startedAt: 1000, updatedAt: 2500 });
  });

  it("does not touch timing for status-only changes", () => {
    const map = updateTransfer({ t1: base }, "t1", { status: "rejected" });
    expect(map.t1.startedAt).toBeUndefined();
    expect(map.t1.updatedAt).toBeUndefined();
  });

  it("does not mutate the input", () => {
    const map = { t1: base };
    updateTransfer(map, "t1", { bytesDone: 5 });
    expect(map.t1.bytesDone).toBe(0);
  });
});

describe("isActiveTransfer", () => {
  it("is true only while waiting or moving bytes", () => {
    expect(isActiveTransfer({ ...base, status: "awaiting-accept" })).toBe(true);
    expect(isActiveTransfer({ ...base, status: "in-progress" })).toBe(true);
    for (const status of ["complete", "rejected", "canceled", "error"] as const) {
      expect(isActiveTransfer({ ...base, status })).toBe(false);
    }
  });
});
