"use client";

import { useI18n } from "@/lib/i18n/context";
import { cn } from "@/lib/cn";
import Card from "./ui/Card";

export type SendTab = "file" | "text";

export default function SendPanel({
  peerName,
  tab,
  onTabChange,
  fileTab,
  textTab,
}: {
  peerName: string | null;
  tab: SendTab;
  onTabChange: (tab: SendTab) => void;
  fileTab: React.ReactNode;
  textTab: React.ReactNode;
}) {
  const { t } = useI18n();

  const tabs: { id: SendTab; label: string }[] = [
    { id: "file", label: t.tabFile },
    { id: "text", label: t.tabText },
  ];

  return (
    <Card>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="min-w-0 truncate text-sm font-medium text-muted">
          {peerName ? t.sendTo(peerName) : t.sectionSend}
        </h2>
        <div role="tablist" className="flex shrink-0 gap-0.5 rounded-full bg-line p-0.5">
          {tabs.map((item) => (
            <button
              key={item.id}
              role="tab"
              id={`send-tab-${item.id}`}
              aria-selected={tab === item.id}
              aria-controls={`send-panel-${item.id}`}
              onClick={() => onTabChange(item.id)}
              className={cn(
                "min-h-9 rounded-full px-3 text-sm font-medium transition outline-none focus-visible:ring-2 focus-visible:ring-accent",
                tab === item.id ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
      {/* Both panels stay mounted so a draft survives switching tabs. */}
      <div role="tabpanel" id="send-panel-file" aria-labelledby="send-tab-file" hidden={tab !== "file"}>
        {fileTab}
      </div>
      <div role="tabpanel" id="send-panel-text" aria-labelledby="send-tab-text" hidden={tab !== "text"}>
        {textTab}
      </div>
    </Card>
  );
}
