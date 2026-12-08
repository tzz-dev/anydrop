"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n/context";
import QrCode from "./QrCode";
import Button from "./ui/Button";

// Shown in the nearby room: a QR code and link for opening the page on another
// device, so it can join without typing the address.
export default function OpenElsewhere() {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const link = `${window.location.origin}/`;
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
    <div className="flex flex-col items-start gap-3 border-t border-line pt-4 sm:flex-row sm:items-center">
      <QrCode value={link} label={t.openElsewhereQr} className="size-28 shrink-0 rounded-lg" />
      <div className="flex min-w-0 flex-col items-start gap-2">
        <h3 className="text-sm font-semibold">{t.openElsewhereTitle}</h3>
        <p className="text-xs text-muted">{t.openElsewhereHint}</p>
        <Button variant="secondary" size="sm" onClick={() => void copy()}>
          {copied ? t.textCopied : t.privateCopyLink}
        </Button>
      </div>
    </div>
  );
}
