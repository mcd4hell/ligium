"use client";

import { useMemo, useRef } from "react";
import { Shuffle, Trophy } from "lucide-react";
import { TeamBadge } from "@/components/ui";
import { knockoutFirstRound, shuffle } from "@/lib/fixtures";
import { koRoundName } from "@/lib/format";
import { ScoreInput, TeamListEditor, ToolActions, toolTeam, useToolState } from "./tool-kit";

type R = { hs: number | null; as: number | null; hp: number | null; ap: number | null };
type S = { title: string; teams: string[]; results: Record<string, R> };

const INITIAL: S = {
  title: "Yaz Kupası",
  teams: ["Kırmızı Şimşekler", "Mavi Kartallar", "Yeşil Vadi", "Sarı Arılar", "Turuncu Fırtına", "Lacivert Yıldız", "Beyaz Güvercin", "Mor Menekşe"],
  results: {},
};
const valid = (x: unknown): x is S => !!x && Array.isArray((x as S).teams) && typeof (x as S).results === "object";
const EMPTY: R = { hs: null, as: null, hp: null, ap: null };

type Node = { key: string; size: number; home: string | null; away: string | null; bye: boolean; r: R; winner: string | null };

function winnerOf(home: string | null, away: string | null, r: R, bye: boolean): string | null {
  if (bye) return home ?? away;
  if (!home || !away || r.hs == null || r.as == null) return null;
  if (r.hs !== r.as) return r.hs > r.as ? home : away;
  if (r.hp == null || r.ap == null || r.hp === r.ap) return null;
  return r.hp > r.ap ? home : away;
}

export function buildBracket(teams: string[], results: Record<string, R>): Node[][] {
  if (teams.length < 2) return [];
  const { size, pairs } = knockoutFirstRound(teams);
  const rounds: Node[][] = [];
  let prev: Node[] = pairs.map(([h, a], slot) => {
    const key = `${size}-${slot}`;
    const bye = !h || !a;
    const r = results[key] ?? EMPTY;
    return { key, size, home: h, away: a, bye, r, winner: winnerOf(h, a, r, bye) };
  });
  rounds.push(prev);
  let s = size / 2;
  while (s >= 2) {
    const cur: Node[] = [];
    for (let slot = 0; slot < s / 2; slot++) {
      const key = `${s}-${slot}`;
      const h = prev[slot * 2]?.winner ?? null;
      const a = prev[slot * 2 + 1]?.winner ?? null;
      const r = results[key] ?? EMPTY;
      cur.push({ key, size: s, home: h, away: a, bye: false, r, winner: winnerOf(h, a, r, false) });
    }
    rounds.push(cur);
    prev = cur;
    s /= 2;
  }
  return rounds;
}

export function KnockoutTool({ initialTeams }: { initialTeams?: string[] }) {
  const [s, set] = useToolState<S>("ligium-tool-knockout", initialTeams ? { ...INITIAL, teams: initialTeams } : INITIAL, valid);
  const ref = useRef<HTMLDivElement>(null);
  const rounds = useMemo(() => buildBracket(s.teams, s.results), [s.teams, s.results]);
  const champion = rounds.at(-1)?.[0]?.winner ?? null;
  const colorIdx = useMemo(() => new Map(s.teams.map((t, i) => [t, i])), [s.teams]);

  const setR = (key: string, patch: Partial<R>) => set({ ...s, results: { ...s.results, [key]: { ...(s.results[key] ?? EMPTY), ...patch } } });

  // Plain render function (not a component) so inputs keep focus across re-renders.
  const row = (n: Node, side: "home" | "away") => {
    const name = n[side];
    const isHome = side === "home";
    const won = n.winner && n.winner === name;
    const draw = n.r.hs != null && n.r.hs === n.r.as;
    return (
      <div className={`flex h-10 items-center gap-2 px-2 ${won ? "font-semibold" : ""} ${name ? "" : "text-faint"}`}>
        {name ? <TeamBadge team={toolTeam(name, colorIdx.get(name) ?? 0)} size={20} /> : <span className="h-5 w-5 shrink-0 rounded border border-dashed border-line-2" />}
        <span className="min-w-0 flex-1 truncate text-sm">{name ?? (n.bye ? "Bay" : "Belirlenecek")}</span>
        {!n.bye && n.home && n.away && (
          <>
            {draw && (
              <ScoreInput small label={`${name} penaltı`} value={isHome ? n.r.hp : n.r.ap} onChange={(v) => setR(n.key, isHome ? { hp: v } : { ap: v })} />
            )}
            <ScoreInput label={`${name} skoru`} value={isHome ? n.r.hs : n.r.as} onChange={(v) => setR(n.key, isHome ? { hs: v } : { as: v })} />
          </>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <section className="surface space-y-4 p-5">
          <div>
            <label className="label" htmlFor="title">Turnuva adı</label>
            <input id="title" className="field" value={s.title} maxLength={60} onChange={(e) => set({ ...s, title: e.target.value })} />
          </div>
          <div>
            <span className="label">Takımlar (sıra = seri başı)</span>
            <TeamListEditor teams={s.teams} onChange={(t) => set({ ...s, teams: t, results: {} })} max={32} />
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              if (Object.keys(s.results).length && !window.confirm("Kura yeniden çekilirse girilen skorlar silinir. Devam edilsin mi?")) return;
              set({ ...s, teams: shuffle(s.teams), results: {} });
            }}
          >
            <Shuffle className="h-4 w-4" aria-hidden /> Kura çek
          </button>
        </section>
        <section className="flex h-fit flex-col gap-5 rounded-[14px] bg-ink p-5 text-white">
          <div>
            <p className="text-sm text-white/70">Nasıl çalışır</p>
            <p className="mt-1">Skorları gir; kazanan bir sonraki tura otomatik geçer. Beraberlikte penaltı kutuları açılır. Takım sayısı 2&apos;nin kuvveti değilse üst sıradakiler ilk turu bay geçer.</p>
          </div>
          {champion && (
            <p className="flex items-center gap-2 text-lg font-bold text-yellow">
              <Trophy className="h-5 w-5" aria-hidden /> Şampiyon: {champion}
            </p>
          )}
          <ToolActions state={s} exportRef={ref} filename="eleme-agaci" onReset={() => set(INITIAL)} dark />
        </section>
      </div>

      <div ref={ref} className="surface overflow-hidden bg-paper">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <p className="display text-2xl">{s.title || "Eleme ağacı"}</p>
          {champion && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-yellow-soft px-3 py-1 text-sm font-semibold">
              <Trophy className="h-4 w-4 text-[#a07c00]" aria-hidden /> {champion}
            </span>
          )}
        </div>
        <div className="overflow-x-auto p-3 sm:p-5">
          <div className="bracket inline-flex min-w-full">
            {rounds.map((r, ri) => (
              <div key={ri} className="flex min-w-[15rem] flex-1 flex-col">
                <div className="mb-3 px-4 text-sm font-semibold text-muted">{koRoundName(r[0]?.size)}</div>
                <div className="flex flex-1 flex-col">
                  {Array.from({ length: Math.ceil(r.length / (ri === rounds.length - 1 ? 1 : 2)) }).map((_, pi) => {
                    const pair = ri === rounds.length - 1 ? r.slice(pi, pi + 1) : r.slice(pi * 2, pi * 2 + 2);
                    return (
                      <div key={pi} className={`bracket-pair relative flex flex-1 flex-col ${ri === rounds.length - 1 ? "is-last" : ""} ${ri === 0 ? "is-first" : ""}`}>
                        {pair.map((n) => (
                          <div key={n.key} className="bracket-cell relative flex flex-1 items-center px-4 py-2">
                            <div className={`w-full overflow-hidden rounded-[10px] border bg-paper ${n.bye ? "border-dashed border-line-2 opacity-70" : n.winner ? "border-line" : "border-line-2"}`}>
                              {row(n, "home")}
                              <div className="h-px bg-line" />
                              {row(n, "away")}
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
        <p className="border-t border-line px-5 py-2 text-[0.7rem] text-faint">ligium ile hazırlandı</p>
      </div>
    </div>
  );
}
