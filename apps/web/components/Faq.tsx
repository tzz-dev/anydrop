"use client";

import { useI18n } from "@/lib/i18n/context";

export default function Faq() {
  const { t } = useI18n();
  return (
    <div className="divide-y divide-line">
      {t.faq.map((item) => (
        <details key={item.q} className="group">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 py-2 text-sm font-medium [&::-webkit-details-marker]:hidden">
            {item.q}
            <span aria-hidden className="shrink-0 text-lg text-muted transition group-open:rotate-45">
              +
            </span>
          </summary>
          <p className="pb-3 text-sm leading-relaxed text-ink/75">{item.a}</p>
        </details>
      ))}
    </div>
  );
}
