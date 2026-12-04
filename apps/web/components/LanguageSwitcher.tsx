"use client";

import { LOCALES, LOCALE_LABELS } from "@/lib/i18n/translations";
import { useI18n } from "@/lib/i18n/context";
import Segmented from "./ui/Segmented";

export default function LanguageSwitcher() {
  const { locale, setLocale } = useI18n();

  return (
    <Segmented
      label="Language"
      value={locale}
      onChange={setLocale}
      options={LOCALES.map((code) => ({ value: code, label: LOCALE_LABELS[code] }))}
    />
  );
}
