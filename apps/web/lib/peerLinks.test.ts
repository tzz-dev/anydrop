import { describe, expect, it } from "vitest";
import type { TransferView } from "../components/TransferProgress";
import { computePeerLinks } from "./peerLinks";

function transfer(patch: Partial<TransferView>): TransferView {
  return {
    transferId: "t1",
    connectionId: "c1",
    name: "a.txt",
    peerName: "Peer",
    size: 100,
    direction: "send",
    bytesDone: 0,
    status: "in-progress",
    ...patch,
  };
}

const none = new Set<string>();

describe("computePeerLinks", () => {
  it("shows waiting while the other side has not accepted", () => {
    const links = computePeerLinks([transfer({ status: "awaiting-accept" })], none);
    expect(links.c1).toEqual({ state: "wait", percent: 0 });
  });

  it("aggregates progress across running transfers to one device", () => {
    const links = computePeerLinks(
      [
        transfer({ transferId: "a", bytesDone: 50, size: 100 }),
        transfer({ transferId: "b", bytesDone: 0, size: 100 }),
      ],
      none,
    );
    expect(links.c1).toEqual({ state: "send", percent: 25 });
  });

  it("reports receiving when nothing is being sent", () => {
    const links = computePeerLinks([transfer({ direction: "receive", bytesDone: 10 })], none);
    expect(links.c1.state).toBe("recv");
  });

  it("shows done and fail until they expire", () => {
    const done = transfer({ transferId: "d", status: "complete", bytesDone: 100 });
    const failed = transfer({ transferId: "f", connectionId: "c2", status: "error" });
    expect(computePeerLinks([done, failed], none)).toEqual({
      c1: { state: "done", percent: 100 },
      c2: { state: "fail", percent: 0 },
    });
    expect(computePeerLinks([done, failed], new Set(["d", "f"]))).toEqual({});
  });

  it("ignores canceled transfers and prefers running ones over finished", () => {
    expect(computePeerLinks([transfer({ status: "canceled" })], none)).toEqual({});
    const links = computePeerLinks(
      [transfer({ transferId: "n", bytesDone: 10 }), transfer({ transferId: "o", status: "complete" })],
      none,
    );
    expect(links.c1.state).toBe("send");
  });
});
