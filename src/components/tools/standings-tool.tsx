"use client";

import { useMemo, useRef, useState } from "react";
import { Shuffle, Trash2 } from "lucide-react";
import { StandingsTable } from "@/components/football";
import { TeamBadge } from "@/components/ui";
import { computeStandings } from "@/lib/standings";
import { roundRobin } from "@/lib/fixtures";
import type { TeamLite } from "@/lib/types";
import { ScoreInput, TeamListEditor, ToolActions, toolTeam, useToolState } from "./tool-kit";

type M = { h: string; a: string; hs: number | null; as: number | null };
type S = { title: string; teams: string[]; matches: M[]; pts: [number, number, number] };

const INITIAL: S = {
  title: "Mahalle Ligi",
  teams: ["Kırmızı Şimşekler", "Mavi Kartallar", "Yeşil Vadi", "Sarı Arılar"],
  matches: [],
  pts: [3, 1, 0],
};
const valid = (x: unknown): x is S => !!x && Array.isArray((x as S).teams) && Array.isArray((x as S).matches) && Array.isArray((x as S).pts);

export function StandingsTool() {
  const [s, set] = useToolState<S>("ligium-tool-standings", INITIAL, valid);
  const ref = useRef<HTMLDivElement>(null);
  const [home, setHome] = useState("");
  const [away, setAway] = useState("");

  const teams: Record<number, TeamLite> = useMemo(
    () => Object.fromEntries(s.teams.map((n, i) => [i, { id: i, slug: "", name: n, ...toolTeam(n, i) }])),
    [s.teams],
  );
  const rows = useMemo(() => {
    const idx = new Map(s.teams.map((n, i) => [n, i]));
    return computeStandings(
      s.teams.map((_, i) => i),
      s.matches.filter((m) => idx.has(m.h) && idx.has(m.a)).map((m, i) => ({ home: idx.get(m.h)!, away: idx.get(m.a)!, hs: m.hs, as: m.as, order: i })),
      { win: s.pts[0], draw: s.pts[1], loss: s.pts[2] },
      (k) => s.teams[k],
    );
  }, [s]);

  const setTeams = (t: string[]) => set({ ...s, teams: t, matches: s.matches.filter((m) => t.includes(m.h) && t.includes(m.a)) });
  const update = (i: number, patch: Partial<M>) => set({ ...s, matches: s.matches.map((m, j) => (j === i ? { ...m, ...patch } : m)) });
  const played = s.matches.filter((m) => m.hs != null && m.as != null).length;

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div className="space-y-6">
        <section className="surface space-y-4 p-5">
          <div>
            <label className="label" htmlFor="title">Tablo başlığı</label>
            <input id="title" className="field" value={s.title} maxLength={60} onChange={(e) => set({ ...s, title: e.target.value })} />
          </div>
          <div>
            <span className="label">Takımlar</span>
            <TeamListEditor teams={s.teams} onChange={setTeams} max={24} />
          </div>
          <fieldset>
            <legend className="label">Puanlama</legend>
            <div className="grid grid-cols-3 gap-2">
              {["Galibiyet", "Beraberlik", "Mağlubiyet"].map((l, i) => (
                <label key={l} className="text-xs text-muted">
                  {l}
                  <input
                    type="number"
                    className="field mt-1 h-10"
                    value={s.pts[i]}
                    min={-5}
                    max={10}
                    onChange={(e) => {
                      const p = [...s.pts] as S["pts"];
                      p[i] = Number(e.target.value) || 0;
                      set({ ...s, pts: p });
                    }}
                  />
                </label>
              ))}
            </div>
          </fieldset>
        </section>

        <section className="surface overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
            <h2 className="font-bold">Maçlar <span className="font-normal text-muted">{played}/{s.matches.length}</span></h2>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                if (s.matches.length && !window.confirm("Mevcut maçlar silinip tüm eşleşmeler oluşturulsun mu?")) return;
                const fx = roundRobin(s.teams).flat().map(([h, a]) => ({ h, a, hs: null, as: null }));
                set({ ...s, matches: fx });
              }}
            >
              <Shuffle className="h-4 w-4" aria-hidden /> Fikstürü oluştur
            </button>
          </div>
          <div className="flex flex-wrap items-end gap-2 border-b border-line bg-chalk/60 px-4 py-3">
            <label className="min-w-0 flex-1 text-xs text-muted">
              Ev sahibi
              <select className="field mt-1 h-10 text-sm" value={home} onChange={(e) => setHome(e.target.value)}>
                <option value="">Seç</option>
                {s.teams.map((t) => <option key={t}>{t}</option>)}
              </select>
            </label>
            <label className="min-w-0 flex-1 text-xs text-muted">
              Deplasman
              <select className="field mt-1 h-10 text-sm" value={away} onChange={(e) => setAway(e.target.value)}>
                <option value="">Seç</option>
                {s.teams.map((t) => <option key={t}>{t}</option>)}
              </select>
            </label>
            <button
              type="button"
              className="btn btn-primary h-10"
              disabled={!home || !away || home === away}
              onClick={() => {
                set({ ...s, matches: [...s.matches, { h: home, a: away, hs: null, as: null }] });
                setHome("");
                setAway("");
              }}
            >
              Maç ekle
            </button>
          </div>
          {s.matches.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted">Tek tek maç ekle ya da herkesin herkesle oynadığı fikstürü oluştur.</p>
          ) : (
            <ul className="max-h-[32rem] divide-y divide-line overflow-y-auto">
              {s.matches.map((m, i) => (
                <li key={i} className="grid grid-cols-[1fr_auto_1fr_auto] items-center gap-2 px-3 py-2 text-sm">
                  <span className="truncate text-right">{m.h}</span>
                  <span className="flex items-center gap-1">
                    <ScoreInput label={`${m.h} skoru`} value={m.hs} onChange={(v) => update(i, { hs: v })} />
                    <span className="text-line-2">:</span>
                    <ScoreInput label={`${m.a} skoru`} value={m.as} onChange={(v) => update(i, { as: v })} />
                  </span>
                  <span className="truncate">{m.a}</span>
                  <button type="button" aria-label="Maçı sil" className="grid h-8 w-8 place-items-center rounded-md text-faint hover:bg-red-soft hover:text-red" onClick={() => set({ ...s, matches: s.matches.filter((_, j) => j !== i) })}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <ToolActions state={s} exportRef={ref} filename="puan-tablosu" onReset={() => set(INITIAL)} />
        <div ref={ref} className="surface overflow-hidden bg-paper">
          <div className="flex items-center justify-between border-b border-line px-4 py-4">
            <div>
              <p className="display text-2xl">{s.title || "Puan tablosu"}</p>
              <p className="text-xs text-muted">{played} maç oynandı</p>
            </div>
            <TeamBadge team={{ short: "LG", color1: "#17603F", color2: "#F2C230" }} size={28} />
          </div>
          <StandingsTable rows={rows} teams={teams} advance={1} advanceLabel="Lider" />
          <p className="border-t border-line px-4 py-2 text-[0.7rem] text-faint">ligium ile hazırlandı</p>
        </div>
      </div>
    </div>
  );
}
