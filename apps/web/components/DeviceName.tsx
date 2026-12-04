"use client";

import { useState } from "react";
import { MAX_DISPLAY_NAME_LENGTH } from "@/lib/identity";
import { useI18n } from "@/lib/i18n/context";
import Button from "./ui/Button";
import { Input } from "./ui/Field";

export default function DeviceName({
  name,
  onRename,
}: {
  name: string | null;
  onRename: (name: string) => void;
}) {
  const { t } = useI18n();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");

  if (!name) return <span>{t.connecting}</span>;

  if (editing) {
    const save = () => {
      if (draft.trim()) onRename(draft);
      setEditing(false);
    };
    return (
      <form
        className="flex items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <Input
          autoFocus
          value={draft}
          maxLength={MAX_DISPLAY_NAME_LENGTH}
          aria-label={t.renameDevice}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape") setEditing(false);
          }}
          className="min-h-9 w-44"
        />
        <Button type="submit" variant="soft" size="sm">
          {t.renameSave}
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setEditing(false)}>
          {t.renameCancel}
        </Button>
      </form>
    );
  }

  return (
    <span className="flex items-center gap-1">
      {t.youAre(name)}
      <Button
        variant="ghost"
        size="icon"
        onClick={() => {
          setDraft(name);
          setEditing(true);
        }}
        aria-label={t.renameDevice}
        title={t.renameDevice}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
        </svg>
      </Button>
    </span>
  );
}
