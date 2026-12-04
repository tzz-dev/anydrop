"use client";

import { useI18n } from "@/lib/i18n/context";

export default function Faq() {
  const { t } = useI18n();
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-sm font-medium text-muted">{t.faqTitle}</h2>
      <div className="divide-y divide-line rounded-card border border-line bg-surface shadow-card">
        {t.faq.map((item) => (
          <details key={item.q} className="group px-4">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 py-2 text-sm font-medium [&::-webkit-details-marker]:hidden">
              {item.q}
              <span aria-hidden className="shrink-0 text-muted/80 transition group-open:rotate-45">
                +
              </span>
            </summary>
            <p className="pb-3 text-sm leading-relaxed text-ink/75">{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
