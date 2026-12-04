"use client";

import { useEffect, useRef, useState } from "react";
import { linkify } from "@/lib/linkify";
import { useI18n } from "@/lib/i18n/context";
import Button from "./ui/Button";
import Card from "./ui/Card";

export interface ReceivedTextView {
  textId: string;
  senderName: string;
  text: string;
}

export default function ReceivedTexts({
  texts,
  onDelete,
}: {
  texts: ReceivedTextView[];
  onDelete: (textId: string) => void;
}) {
  const { t } = useI18n();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async (item: ReceivedTextView) => {
    try {
      await navigator.clipboard.writeText(item.text);
    } catch {
      return;
    }
    setCopiedId(item.textId);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopiedId(null), 1500);
  };

  if (texts.length === 0) return null;

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-sm font-medium text-muted">{t.sectionReceivedTexts}</h2>
      {/* A live region so screen readers announce newly received text. */}
      <div role="log" aria-live="polite" className="flex flex-col gap-2">
        {[...texts].reverse().map((item) => (
          <Card key={item.textId} className="flex items-start justify-between gap-3 p-3 text-sm sm:p-3">
            <div className="min-w-0">
              <p className="text-xs text-muted">{t.textFrom(item.senderName)}</p>
              <p className="whitespace-pre-wrap break-words">
                {linkify(item.text).map((part, index) =>
                  part.type === "link" ? (
                    <a
                      key={index}
                      href={part.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-accent underline"
                    >
                      {part.value}
                    </a>
                  ) : (
                    <span key={index}>{part.value}</span>
                  ),
                )}
              </p>
            </div>
            <div className="flex shrink-0 flex-col items-end">
              <Button variant="soft" size="sm" onClick={() => void copy(item)}>
                {copiedId === item.textId ? t.textCopied : t.textCopy}
              </Button>
              <Button variant="ghost" size="sm" onClick={() => onDelete(item.textId)}>
                {t.textDelete}
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </section>
  );
}
