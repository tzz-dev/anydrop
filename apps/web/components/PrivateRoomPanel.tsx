"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n/context";
import { buildRoomLink, formatRoomCode, normalizeRoomCode } from "@/lib/privateRoom";
import QrCode from "./QrCode";
import Button from "./ui/Button";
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
      <div className="flex flex-col gap-4">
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
      </div>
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
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted">{t.privateActiveIntro}</p>
      <p className="text-center font-mono text-2xl font-semibold tracking-wider">{formatRoomCode(roomCode)}</p>
      <div className="flex flex-col items-center gap-3">
        <QrCode value={link} label={t.privateQrLabel} />
        <div className="flex w-full min-w-0 flex-col gap-2">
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
      <div className="border-t border-line pt-4">
        <Button variant="danger" onClick={onLeave}>
          {t.privateLeave}
        </Button>
      </div>
    </div>
  );
}
