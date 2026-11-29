"use client";

import { useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { GitFork, Shuffle } from "lucide-react";
import { StandingsTable } from "@/components/football";
import { TeamBadge } from "@/components/ui";
import { distributeGroups, GROUP_LETTERS, knockoutFirstRound, roundRobin, shuffle } from "@/lib/fixtures";
import { computeStandings } from "@/lib/standings";
import type { TeamLite } from "@/lib/types";
import { ScoreInput, TeamListEditor, ToolActions, toolTeam, useToolState } from "./tool-kit";

type S = {
  title: string;
  teams: string[];
  groupCount: number;
  advance: number;
  groups: string[][];
  results: Record<string, [number | null, number | null]>;
};

const TEAMS = ["Kırmızı Şimşekler", "Mavi Kartallar", "Yeşil Vadi", "Sarı Arılar", "Turuncu Fırtına", "Lacivert Yıldız", "Beyaz Güvercin", "Mor Menekşe"];
const INITIAL: S = { title: "Grup Kupası", teams: TEAMS, groupCount: 2, advance: 2, groups: distributeGroups(TEAMS, 2), results: {} };
const valid = (x: unknown): x is S => !!x && Array.isArray((x as S).groups) && Array.isArray((x as S).teams);

export function GroupsTool() {
  const [s, set] = useToolState<S>("ligium-tool-groups", INITIAL, valid);
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const colorIdx = useMemo(() => new Map(s.teams.map((t, i) => [t, i])), [s.teams]);

  const draw = (teams: string[], groupCount: number, keep = false) => {
    if (!keep && Object.keys(s.results).length && !window.confirm("Kura yeniden çekilirse girilen skorlar silinir. Devam edilsin mi?")) return;
    set({ ...s, teams, groupCount, groups: distributeGroups(keep ? teams : shuffle(teams), groupCount), results: {} });
  };

  const data = useMemo(
    () =>
      s.groups.map((g, gi) => {
        const teams: Record<number, TeamLite> = Object.fromEntries(g.map((n, i) => [i, { id: i, slug: "", name: n, ...toolTeam(n, colorIdx.get(n) ?? i) }]));
        const fixtures = roundRobin(g).flat();
        const results = fixtures.map(([h, a]) => {
          const r = s.results[`${gi}|${h}|${a}`] ?? [null, null];
          return { home: g.indexOf(h), away: g.indexOf(a), hs: r[0], as: r[1] };
        });
        const rows = computeStandings(g.map((_, i) => i), results, undefined, (k) => g[k]);
        const done = results.every((r) => r.hs != null && r.as != null);
        return { gi, g, teams, fixtures, rows, done };
      }),
    [s.groups, s.results, colorIdx],
  );

  const qualifiers = useMemo(() => {
    const out: string[] = [];
    for (let pos = 0; pos < s.advance; pos++) for (const d of data) if (d.rows[pos]) out.push(d.g[d.rows[pos].key]);
    return out;
  }, [data, s.advance]);
  const pairs = qualifiers.length >= 2 ? knockoutFirstRound(qualifiers).pairs : [];
  const allDone = data.length > 0 && data.every((d) => d.done);
  const tooFew = s.teams.length < s.groupCount * 2;

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <section className="surface space-y-4 p-5">
          <div>
            <label className="label" htmlFor="title">Turnuva adı</label>
            <input id="title" className="field" value={s.title} maxLength={60} onChange={(e) => set({ ...s, title: e.target.value })} />
          </div>
          <div>
            <span className="label">Takımlar</span>
            <TeamListEditor teams={s.teams} onChange={(t) => draw(t, s.groupCount, true)} max={32} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-sm font-semibold text-ink-2">
              Grup sayısı
              <select className="field mt-1" value={s.groupCount} onChange={(e) => draw(s.teams, Number(e.target.value), true)}>
                {[1, 2, 3, 4, 6, 8].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
            <label className="text-sm font-semibold text-ink-2">
              Gruptan çıkan
              <select className="field mt-1" value={s.advance} onChange={(e) => set({ ...s, advance: Number(e.target.value) })}>
                {[1, 2, 3, 4].map((n) => <option key={n} value={n}>İlk {n}</option>)}
              </select>
            </label>
          </div>
          {tooFew && <p className="text-sm text-red">{s.groupCount} grup için en az {s.groupCount * 2} takım gerekir.</p>}
          <button type="button" className="btn btn-primary btn-sm" onClick={() => draw(s.teams, s.groupCount)} disabled={tooFew}>
            <Shuffle className="h-4 w-4" aria-hidden /> Kura çek
          </button>
        </section>
        <section className="flex h-fit flex-col gap-5 rounded-[14px] bg-ink p-5 text-white">
          <div>
            <p className="text-sm text-white/70">Nasıl çalışır</p>
            <p className="mt-1">Kura çek, grup maçlarının skorlarını gir. Gruplardan çıkanlar çapraz eşleşir: bir grubun birincisi diğer grubun ikincisiyle oynar.</p>
          </div>
          <ToolActions state={s} exportRef={ref} filename="grup-asamasi" onReset={() => set(INITIAL)} dark />
        </section>
      </div>

      <div ref={ref} className="space-y-6 rounded-[14px] bg-chalk">
        <p className="display px-1 text-3xl">{s.title || "Grup aşaması"}</p>
        <div className="grid gap-6 xl:grid-cols-2">
          {data.map((d) => (
            <section key={d.gi} className="surface overflow-hidden">
              <div className="flex items-center justify-between border-b border-line px-4 py-3">
                <h2 className="font-bold">{GROUP_LETTERS[d.gi]} Grubu</h2>
                {d.done && <span className="text-xs font-semibold text-win">Tamamlandı</span>}
              </div>
              <StandingsTable rows={d.rows} teams={d.teams} advance={s.advance} advanceLabel="Eleme turuna çıkar" compact />
              <ul className="divide-y divide-line border-t border-line bg-chalk/40">
                {d.fixtures.map(([h, a]) => {
                  const key = `${d.gi}|${h}|${a}`;
                  const r = s.results[key] ?? [null, null];
                  const upd = (i: 0 | 1, v: number | null) => {
                    const n: [number | null, number | null] = [...r];
                    n[i] = v;
                    set({ ...s, results: { ...s.results, [key]: n } });
                  };
                  return (
                    <li key={key} className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 py-1.5 text-sm">
                      <span className="truncate text-right">{h}</span>
                      <span className="flex items-center gap-1">
                        <ScoreInput small label={`${h} skoru`} value={r[0]} onChange={(v) => upd(0, v)} />
                        <span className="text-line-2">:</span>
                        <ScoreInput small label={`${a} skoru`} value={r[1]} onChange={(v) => upd(1, v)} />
                      </span>
                      <span className="truncate">{a}</span>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>

        {pairs.length > 0 && (
          <section className="surface p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-bold">Eleme eşleşmeleri</h2>
                <p className="text-sm text-muted">{allDone ? "Gruplar tamamlandı." : "Şu anki sıralamaya göre; gruplar bittikçe değişebilir."}</p>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  localStorage.setItem("ligium-tool-knockout", JSON.stringify({ title: `${s.title} Eleme`, teams: qualifiers, results: {} }));
                  router.push("/araclar/eleme-agaci");
                }}
              >
                <GitFork className="h-4 w-4" aria-hidden /> Eleme ağacına aktar
              </button>
            </div>
            <ul className="grid gap-2 sm:grid-cols-2">
              {pairs.map(([h, a], i) => (
                <li key={i} className="flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm">
                  {h ? <TeamBadge team={toolTeam(h, colorIdx.get(h) ?? 0)} size={20} /> : null}
                  <span className="min-w-0 flex-1 truncate">{h ?? "Bay"}</span>
                  <span className="text-faint">-</span>
                  <span className="min-w-0 flex-1 truncate text-right">{a ?? "Bay"}</span>
                  {a ? <TeamBadge team={toolTeam(a, colorIdx.get(a) ?? 0)} size={20} /> : null}
                </li>
              ))}
            </ul>
          </section>
        )}
        <p className="px-1 pb-1 text-[0.7rem] text-faint">ligium ile hazırlandı</p>
      </div>
    </div>
  );
}
