"use client";

import { useId, useState } from "react";

export function FeatureTabs({ tabs }: { tabs: { title: string; text: string; panel: React.ReactNode }[] }) {
  const [active, setActive] = useState(0);
  const id = useId();
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
      <div role="tablist" aria-orientation="vertical" className="flex flex-col">
        {tabs.map((t, i) => {
          const on = i === active;
          return (
            <button
              key={t.title}
              role="tab"
              id={`${id}-tab-${i}`}
              aria-selected={on}
              aria-controls={`${id}-panel-${i}`}
              tabIndex={on ? 0 : -1}
              onClick={() => setActive(i)}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown" || e.key === "ArrowRight") {
                  e.preventDefault();
                  const n = (i + 1) % tabs.length;
                  setActive(n);
                  document.getElementById(`${id}-tab-${n}`)?.focus();
                }
                if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
                  e.preventDefault();
                  const n = (i - 1 + tabs.length) % tabs.length;
                  setActive(n);
                  document.getElementById(`${id}-tab-${n}`)?.focus();
                }
              }}
              className={`group relative border-l-2 py-4 pl-5 pr-2 text-left transition-colors ${on ? "border-turf" : "border-line hover:border-line-2"}`}
            >
              <span className={`block text-lg font-bold ${on ? "text-ink" : "text-muted group-hover:text-ink-2"}`}>{t.title}</span>
              <span className={`grid transition-[grid-template-rows] duration-300 ${on ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                <span className="overflow-hidden">
                  <span className="block pt-1.5 text-[0.95rem] text-ink-2">{t.text}</span>
                </span>
              </span>
            </button>
          );
        })}
      </div>
      {tabs.map((t, i) => (
        <div
          key={t.title}
          role="tabpanel"
          id={`${id}-panel-${i}`}
          aria-labelledby={`${id}-tab-${i}`}
          hidden={i !== active}
          className="rise"
        >
          {t.panel}
        </div>
      ))}
    </div>
  );
}
