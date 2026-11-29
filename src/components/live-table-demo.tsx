"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { computeStandings } from "@/lib/standings";
import { TeamBadge } from "./ui";

type T = { id: string; name: string; short: string; color1: string; color2: string };

const TEAMS: T[] = [
  { id: "a", name: "Moda Rüzgârı", short: "MOD", color1: "#1B4F8F", color2: "#FFFFFF" },
  { id: "b", name: "Yeldeğirmeni FK", short: "YEL", color1: "#C8312B", color2: "#F4F4F4" },
  { id: "c", name: "Kurbağalıdere SK", short: "KUR", color1: "#0F7A5A", color2: "#F2D33C" },
  { id: "d", name: "Fikirtepe Yıldız", short: "FİK", color1: "#E8A317", color2: "#14213D" },
  { id: "e", name: "Hasanpaşa Gücü", short: "HAS", color1: "#8A1C3B", color2: "#E7C873" },
  { id: "f", name: "Koşuyolu United", short: "KOŞ", color1: "#2B2B2B", color2: "#E9E9E9" },
];
const byId = Object.fromEntries(TEAMS.map((t) => [t.id, t]));

// Previous matchdays (fixed)
const PAST = [
  ["a", "b", 2, 1], ["c", "d", 1, 1], ["e", "f", 0, 2],
  ["a", "c", 1, 3], ["b", "e", 2, 2], ["d", "f", 3, 1],
  ["f", "a", 1, 1], ["d", "b", 0, 1], ["c", "e", 2, 0],
] as const;

// This week — editable
const LIVE: [string, string][] = [["b", "c"], ["a", "d"], ["e", "f"]];

export function LiveTableDemo() {
  const [scores, setScores] = useState<[number, number][]>([[1, 1], [0, 0], [2, 1]]);
  const rowRefs = useRef(new Map<string, HTMLLIElement>());
  const lastTops = useRef(new Map<string, number>());

  const rows = useMemo(() => {
    const results = [
      ...PAST.map(([h, a, hs, as], i) => ({ home: h, away: a, hs, as, order: i })),
      ...LIVE.map(([h, a], i) => ({ home: h, away: a, hs: scores[i][0], as: scores[i][1], order: 100 + i })),
    ];
    return computeStandings(TEAMS.map((t) => t.id), results, undefined, (k) => byId[k].name);
  }, [scores]);

  // FLIP animation: rows glide to their new position.
  useLayoutEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    rowRefs.current.forEach((el, key) => {
      const top = el.getBoundingClientRect().top;
      const prev = lastTops.current.get(key);
      if (prev != null && prev !== top && !reduce) {
        el.animate([{ transform: `translateY(${prev - top}px)` }, { transform: "translateY(0)" }], {
          duration: 420,
          easing: "cubic-bezier(.2,.8,.2,1)",
        });
      }
      lastTops.current.set(key, top);
    });
  }, [rows]);

  const bump = (i: number, side: 0 | 1, d: number) =>
    setScores((s) => s.map((x, j) => (j === i ? (side === 0 ? [Math.max(0, Math.min(9, x[0] + d)), x[1]] : [x[0], Math.max(0, Math.min(9, x[1] + d))]) : x)) as [number, number][]);

  return (
    <div className="overflow-hidden rounded-xl bg-paper shadow-[0_18px_36px_-16px_rgb(0_0_0/0.55)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-turf-soft/60 px-3 py-3 sm:px-4">
        <div>
          <p className="text-sm font-bold">Skorları değiştir, tabloyu izle</p>
          <p className="text-xs text-muted">4. hafta · Örnek maçlar</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-turf-soft px-2.5 py-1 text-xs font-semibold text-turf-deep">
          <span className="h-1.5 w-1.5 rounded-full bg-turf" aria-hidden /> Canlı tablo
        </span>
      </div>

      <ul className="divide-y divide-line">
        {LIVE.map(([h, a], i) => (
          <li key={i} className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 py-2.5 sm:px-4">
            <span className="flex min-w-0 items-center justify-end gap-2 text-sm">
              <span className="hidden truncate text-right sm:inline">{byId[h].name}</span>
              <span className="font-semibold sm:hidden">{byId[h].short}</span>
              <span className="hidden sm:inline-flex"><TeamBadge team={byId[h]} size={22} /></span>
            </span>
            <span className="flex items-center gap-1">
              <Stepper label={`${byId[h].name} golü`} value={scores[i][0]} onChange={(d) => bump(i, 0, d)} />
              <span className="text-line-2">:</span>
              <Stepper label={`${byId[a].name} golü`} value={scores[i][1]} onChange={(d) => bump(i, 1, d)} />
            </span>
            <span className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden sm:inline-flex"><TeamBadge team={byId[a]} size={22} /></span>
              <span className="hidden truncate sm:inline">{byId[a].name}</span>
              <span className="font-semibold sm:hidden">{byId[a].short}</span>
            </span>
          </li>
        ))}
      </ul>

      <div className="border-t-4 border-chalk bg-paper">
        <div className="grid grid-cols-[2rem_1fr_repeat(3,2.1rem)_2.6rem] gap-x-1 px-3 pb-1 pt-3 text-[0.7rem] font-semibold text-muted sm:px-4">
          <span className="text-center">#</span>
          <span>Takım</span>
          <span className="text-center">O</span>
          <span className="text-center">Av</span>
          <span className="text-center">Form</span>
          <span className="text-center">P</span>
        </div>
        <ol aria-live="polite" aria-label="Puan durumu">
          {rows.map((r, i) => {
            const t = byId[r.key];
            return (
              <li
                key={r.key}
                ref={(el) => {
                  if (el) rowRefs.current.set(r.key, el);
                }}
                className="relative grid grid-cols-[2rem_1fr_repeat(3,2.1rem)_2.6rem] items-center gap-x-1 bg-paper px-3 py-1.5 text-sm tnum sm:px-4"
              >
                {i < 2 && <span className="absolute inset-y-1.5 left-0 w-[3px] rounded-r bg-turf" aria-hidden />}
                <span className="flex items-center justify-center gap-0.5 font-semibold text-muted">
                  {i + 1}
                </span>
                <span className="flex min-w-0 items-center gap-2">
                  <TeamBadge team={t} size={22} />
                  <span className="truncate font-medium">{t.name}</span>
                </span>
                <span className="text-center">{r.p}</span>
                <span className={`text-center ${r.gd > 0 ? "text-win" : r.gd < 0 ? "text-red" : "text-muted"}`}>{r.gd > 0 ? `+${r.gd}` : r.gd}</span>
                <span className="text-center">
                  <span
                    className={`inline-block h-2.5 w-2.5 rounded-full ${r.form.at(-1) === "G" ? "bg-win" : r.form.at(-1) === "M" ? "bg-red" : "bg-draw"}`}
                    title="Son maç"
                  />
                </span>
                <span className="text-center text-base font-bold">{r.pts}</span>
              </li>
            );
          })}
        </ol>
        <p className="px-4 pb-3 pt-1 text-[0.7rem] text-muted">Sıralama: puan, averaj, atılan gol.</p>
      </div>
    </div>
  );
}

function Stepper({ value, onChange, label }: { value: number; onChange: (d: number) => void; label: string }) {
  return (
    <span className="inline-flex items-center rounded-md border border-line-2 bg-chalk">
      <button type="button" aria-label={`${label} azalt`} disabled={value === 0} onClick={() => onChange(-1)} className="grid h-9 w-6 place-items-center text-muted hover:text-ink disabled:opacity-40 sm:w-7">
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span className="w-5 text-center display text-xl tnum" aria-label={label}>{value}</span>
      <button type="button" aria-label={`${label} artır`} disabled={value === 9} onClick={() => onChange(1)} className="grid h-9 w-6 place-items-center text-muted hover:text-ink disabled:opacity-40 sm:w-7">
        <Plus className="h-3.5 w-3.5" />
      </button>
    </span>
  );
}
