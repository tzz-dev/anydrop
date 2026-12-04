"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n/context";
import { buildRoomLink, formatRoomCode, normalizeRoomCode } from "@/lib/privateRoom";
import QrCode from "./QrCode";
import Button from "./ui/Button";
import Card from "./ui/Card";
import { Input } from "./ui/Field";

export default function PrivateRoomPanel({
  roomCode,
  onCreate,
  onJoin,
  onLeave,
}: {
  roomCode: string | null;
  onCreate: () => void;
  onJoin: (code: string) => void;
  onLeave: () => void;
}) {
  const { t } = useI18n();
  const [draft, setDraft] = useState("");
  const [invalid, setInvalid] = useState(false);
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const join = () => {
    const code = normalizeRoomCode(draft);
    if (!code) {
      setInvalid(true);
      return;
    }
    setDraft("");
    setInvalid(false);
    onJoin(code);
  };

  if (!roomCode) {
    return (
      <Card className="flex flex-col gap-3">
        <h2 className="text-sm font-medium">{t.privateTitle}</h2>
        <p className="text-sm text-muted">{t.privateIntro}</p>
        <div>
          <Button variant="primary" onClick={onCreate}>
            {t.privateCreate}
          </Button>
        </div>
        <form
          className="flex flex-col gap-1"
          onSubmit={(event) => {
            event.preventDefault();
            join();
          }}
        >
          <label htmlFor="room-code" className="text-xs text-muted">
            {t.privateJoinLabel}
          </label>
          <div className="flex gap-2">
            <Input
              id="room-code"
              value={draft}
              onChange={(event) => {
                setDraft(event.target.value);
                setInvalid(false);
              }}
              placeholder={t.privateJoinPlaceholder}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              aria-invalid={invalid}
              className="min-w-0 flex-1 font-mono uppercase"
            />
            <Button type="submit" variant="soft" disabled={!draft.trim()}>
              {t.privateJoin}
            </Button>
          </div>
          {invalid && (
            <p role="alert" className="text-xs text-bad">
              {t.privateInvalidCode}
            </p>
          )}
        </form>
      </Card>
    );
  }

  const link = buildRoomLink(window.location.origin, roomCode);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      return;
    }
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1500);
  };

  return (
    <Card tone="accent" className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-medium">
          {t.privateTitle} · <span className="font-mono">{formatRoomCode(roomCode)}</span>
        </h2>
        <Button variant="danger" size="sm" className="shrink-0" onClick={onLeave}>
          {t.privateLeave}
        </Button>
      </div>
      <p className="text-sm text-muted">{t.privateActiveIntro}</p>
      <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
        <QrCode value={link} label={t.privateQrLabel} />
        <div className="flex min-w-0 flex-1 flex-col gap-2 self-stretch">
          <label htmlFor="room-link" className="text-xs text-muted">
            {t.privateLinkLabel}
          </label>
          <Input
            id="room-link"
            readOnly
            value={link}
            onFocus={(event) => event.currentTarget.select()}
            className="w-full font-mono text-xs"
          />
          <div>
            <Button variant="primary" onClick={() => void copy()}>
              {copied ? t.textCopied : t.privateCopyLink}
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}
