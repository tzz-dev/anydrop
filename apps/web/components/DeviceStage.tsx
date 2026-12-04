"use client";

import type { CSSProperties } from "react";
import type { PeerInfo } from "@anydrop/protocol";
import type { PeerLink } from "@/lib/peerLinks";
import { useI18n } from "@/lib/i18n/context";
import { cn } from "@/lib/cn";
import DeviceAvatar from "./DeviceAvatar";

// Up to this many devices sit on the radar; more than that become a grid.
const RADAR_MAX = 4;
const VIEW = 320;
const CENTER = VIEW / 2;
const RADIUS = 0.36 * VIEW;

const IDLE: PeerLink = { state: "idle", percent: 0 };

function position(count: number, index: number): { x: number; y: number } {
  const angle = ((-55 + (360 / count) * index) * Math.PI) / 180;
  return { x: CENTER + Math.cos(angle) * RADIUS, y: CENTER + Math.sin(angle) * RADIUS };
}

function pct(value: number): string {
  return `${(value / VIEW) * 100}%`;
}

export default function DeviceStage({
  peers,
  links,
  selectedConnectionId,
  myName,
  myPeerId,
  privateRoom,
  onSelect,
}: {
  peers: PeerInfo[];
  links: Record<string, PeerLink>;
  selectedConnectionId: string | null;
  myName: string | null;
  myPeerId: string | null;
  privateRoom: boolean;
  onSelect: (connectionId: string) => void;
}) {
  const { t } = useI18n();
  const linkOf = (peer: PeerInfo) => links[peer.connectionId] ?? IDLE;
  const radar = peers.length <= RADAR_MAX;

  // One line under the stage says what is going on right now. Running
  // transfers come first, then waiting ones, then the most recent result.
  const rank = { send: 0, recv: 0, wait: 1, done: 2, fail: 2, idle: 3 } as const;
  const focus = peers
    .map((peer) => ({ peer, link: linkOf(peer) }))
    .filter(({ link }) => link.state !== "idle")
    .sort((a, b) => rank[a.link.state] - rank[b.link.state])[0];

  let status: string;
  let detail: string | null = null;
  if (peers.length === 0) {
    status = privateRoom ? t.peersEmptyPrivateTitle : t.peersEmptyTitle;
    detail = privateRoom ? t.peersEmptyPrivateHint : t.peersEmptyHint;
  } else if (focus && focus.link.state !== "idle") {
    const name = focus.peer.displayName;
    const percent = focus.link.percent;
    status = {
      wait: t.stageLink.wait(name),
      send: t.stageLink.send(name, percent),
      recv: t.stageLink.recv(name, percent),
      done: t.stageLink.done(name),
      fail: t.stageLink.fail(name),
    }[focus.link.state];
  } else {
    status = t.stageFound(peers.length);
    detail = t.stageSelectHint;
  }

  const shortText = (link: PeerLink): string | null => {
    switch (link.state) {
      case "wait":
        return t.stageShort.wait;
      case "send":
        return t.stageShort.send(link.percent);
      case "recv":
        return t.stageShort.recv(link.percent);
      case "done":
        return t.stageShort.done;
      case "fail":
        return t.stageShort.fail;
      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {radar ? (
        <div className="relative mx-auto aspect-square w-full max-w-[300px] sm:max-w-[380px]">
          <svg viewBox={`0 0 ${VIEW} ${VIEW}`} className="absolute inset-0 h-full w-full" aria-hidden="true">
            {[52, 104, 156].map((r) => (
              <circle key={r} cx={CENTER} cy={CENTER} r={r} fill="none" stroke="var(--line)" strokeWidth={1.5} />
            ))}
            {peers.map((peer, index) => {
              const link = linkOf(peer);
              const selected = peer.connectionId === selectedConnectionId;
              if (link.state === "idle" && !selected) return null;
              const { x, y } = position(peers.length, index);
              const moving = link.state === "send" || link.state === "recv";
              // Dots ride along the line in the direction the data flows.
              const path = link.state === "recv" ? `M${x},${y} L${CENTER},${CENTER}` : `M${CENTER},${CENTER} L${x},${y}`;
              return (
                <g key={peer.connectionId} className="stage-link" data-link={link.state}>
                  <line x1={CENTER} y1={CENTER} x2={x} y2={y} />
                  {moving &&
                    [0, 0.4, 0.8].map((delay) => (
                      <circle key={delay} className="stage-dot" r={3.5} fill="var(--accent)" opacity={0}>
                        <set attributeName="opacity" to="1" begin={`${delay}s`} />
                        <animateMotion dur="1.2s" begin={`${delay}s`} repeatCount="indefinite" path={path} />
                      </circle>
                    ))}
                </g>
              );
            })}
          </svg>

          {peers.length === 0 && (
            <>
              <div className="stage-sweep absolute inset-0 rounded-full" aria-hidden="true" />
              {[0, 1.05, 2.1].map((delay) => (
                <div
                  key={delay}
                  aria-hidden="true"
                  className="stage-ripple absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full"
                  style={{ animationDelay: `${delay}s` }}
                />
              ))}
            </>
          )}

          <div className="absolute left-1/2 top-1/2 z-[2] flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1">
            <DeviceAvatar id={myPeerId ?? "me"} name={myName ?? "?"} size="lg" className="rounded-2xl" />
            <span className="max-w-28 truncate rounded-full border border-line bg-surface px-2.5 text-xs font-semibold text-muted">
              {t.youLabel}
              {myName ? ` · ${myName}` : ""}
            </span>
          </div>

          {peers.map((peer, index) => {
            const link = linkOf(peer);
            const { x, y } = position(peers.length, index);
            const selected = peer.connectionId === selectedConnectionId;
            const short = shortText(link);
            return (
              <button
                key={peer.connectionId}
                type="button"
                data-link={link.state}
                aria-pressed={selected}
                aria-label={short ? `${peer.displayName}, ${short}` : peer.displayName}
                onClick={() => onSelect(peer.connectionId)}
                className="stage-bubble group absolute z-[3] flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 rounded-2xl p-1 outline-none"
                style={{ left: pct(x), top: pct(y), animationDelay: `${index * 90}ms` }}
              >
                <span
                  className={cn(
                    "stage-ring relative block size-16 rounded-full border-2 bg-surface p-[3px] group-focus-visible:ring-2 group-focus-visible:ring-accent",
                    selected ? "border-accent shadow-[0_0_0_4px_var(--accent-soft)]" : "border-line",
                  )}
                  style={{ "--p": link.percent } as CSSProperties}
                >
                  <DeviceAvatar id={peer.peerId} name={peer.displayName} size="lg" className="h-full w-full" />
                  <i
                    aria-hidden="true"
                    className="stage-badge absolute -right-1 -top-1 hidden size-5 rounded-full text-center text-xs font-bold not-italic leading-5 text-white"
                  />
                </span>
                <span
                  className={cn(
                    "max-w-28 truncate rounded-lg border bg-surface px-2 py-0.5 text-xs font-semibold",
                    selected ? "border-accent text-accent" : "border-line",
                  )}
                >
                  {peer.displayName}
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-[repeat(auto-fill,minmax(200px,1fr))]">
          {peers.map((peer) => {
            const link = linkOf(peer);
            const selected = peer.connectionId === selectedConnectionId;
            return (
              <button
                key={peer.connectionId}
                type="button"
                data-link={link.state}
                aria-pressed={selected}
                onClick={() => onSelect(peer.connectionId)}
                style={{ "--p": link.percent } as CSSProperties}
                className={cn(
                  "stage-card relative flex min-h-14 min-w-0 items-center gap-2.5 overflow-hidden rounded-2xl border bg-surface p-2.5 sm:min-h-16 sm:gap-3 sm:p-3 text-left outline-none transition focus-visible:ring-2 focus-visible:ring-accent",
                  selected ? "border-accent shadow-[0_0_0_3px_var(--accent-soft)]" : "border-line hover:border-accent/50",
                )}
              >
                <DeviceAvatar id={peer.peerId} name={peer.displayName} size="sm" />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{peer.displayName}</span>
                  {shortText(link) && <span className="block truncate text-xs text-muted">{shortText(link)}</span>}
                </span>
                <i aria-hidden="true" className="stage-mini absolute bottom-0 left-0 hidden h-[3px]" />
              </button>
            );
          })}
        </div>
      )}

      <div className="min-h-12 text-center" aria-live="polite">
        <p className="text-sm font-semibold">{status}</p>
        {detail && <p className="text-xs text-muted">{detail}</p>}
      </div>
    </div>
  );
}
