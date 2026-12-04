"use client";

import type { RoomStatus } from "@/lib/useRoom";
import { useI18n } from "@/lib/i18n/context";
import { cn } from "@/lib/cn";
import Pill from "./ui/Pill";

const TONE = { connecting: "warn", connected: "good", disconnected: "bad" } as const;

export default function ConnectionStatus({ status }: { status: RoomStatus }) {
  const { t } = useI18n();
  const label =
    status === "connected" ? t.statusConnected : status === "connecting" ? t.connecting : t.connectionLost;
  return (
    <Pill role="status" tone={TONE[status]}>
      <span aria-hidden="true" className={cn("size-2 rounded-full bg-current", status === "connecting" && "animate-pulse")} />
      {label}
    </Pill>
  );
}
