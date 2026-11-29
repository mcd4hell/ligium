"use client";

import { useActionState, useMemo, useState } from "react";
import { createTournamentAction } from "@/app/actions/panel";
import { FormError } from "./auth-forms";
import { TeamBadge } from "./ui";
import { nextPow2 } from "@/lib/fixtures";
import type { TeamLite } from "@/lib/types";

const FORMATS = [
  { v: "league", title: "Lig usulü", text: "Herkes herkesle oynar, puan tablosu belirler." },
  { v: "knockout", title: "Eleme usulü", text: "Tek maç eleme, beraberlikte penaltı." },
  { v: "groups", title: "Gruplar + eleme", text: "Grup maçları, ardından eleme ağacı." },
] as const;

export function TournamentForm({ leagueId, teams, defaultDate }: { leagueId: number; teams: TeamLite[]; defaultDate: string }) {
  const [state, action, pending] = useActionState(createTournamentAction, undefined);
  const [format, setFormat] = useState<"league" | "knockout" | "groups">("league");
  const [selected, setSelected] = useState<Set<number>>(new Set(teams.map((t) => t.id)));
  const [legs, setLegs] = useState(1);
  const [groups, setGroups] = useState(2);
  const [advance, setAdvance] = useState(2);

  const n = selected.size;
  const summary = useMemo(() => {
    if (n < 2) return "En az 2 takım seç.";
    if (format === "league") {
      const rounds = (n % 2 ? n : n - 1) * legs;
      return `${rounds} hafta, toplam ${(n * (n - 1) / 2) * legs} maç.`;
    }
    if (format === "knockout") {
      const size = nextPow2(n);
      const byes = size - n;
      return `${Math.log2(size)} tur, ${n - 1} maç${byes ? `, ${byes} takım ilk turu bay geçer` : ""}.`;
    }
    if (n < groups * 2) return `${groups} grup için en az ${groups * 2} takım gerekir.`;
    const per = Math.floor(n / groups);
    const extra = n % groups;
    let groupMatches = 0;
    for (let g = 0; g < groups; g++) {
      const k = per + (g < extra ? 1 : 0);
      groupMatches += (k * (k - 1)) / 2 * legs;
    }
    const q = groups * advance;
    return `${groups} grup (${per}${extra ? `-${per + 1}` : ""} takım), ${groupMatches} grup maçı. Gruplardan ${q} takım eleme turuna çıkar.`;
  }, [n, format, legs, groups, advance]);

  const toggle = (id: number) =>
    setSelected((s) => {
      const c = new Set(s);
      if (c.has(id)) c.delete(id);
      else c.add(id);
      return c;
    });

  return (
    <form action={action} className="grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <input type="hidden" name="league_id" value={leagueId} />
      <div className="space-y-8">
        <FormError msg={state?.error} />
        <div className="surface space-y-5 p-6">
          <div>
            <label className="label" htmlFor="name">Turnuva adı</label>
            <input className="field" id="name" name="name" required minLength={3} maxLength={80} placeholder="Örn. 2026 Bahar Ligi" />
          </div>
          <fieldset>
            <legend className="label">Format</legend>
            <div className="grid gap-3 sm:grid-cols-3">
              {FORMATS.map((f) => (
                <label
                  key={f.v}
                  className={`cursor-pointer rounded-xl border p-4 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-turf ${format === f.v ? "border-turf bg-turf-soft" : "border-line-2 bg-white hover:border-ink-2"}`}
                >
                  <input type="radio" name="format" value={f.v} checked={format === f.v} onChange={() => setFormat(f.v)} className="sr-only" />
                  <span className="block font-bold">{f.title}</span>
                  <span className="mt-1 block text-sm text-ink-2">{f.text}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-3">
            {format !== "knockout" && (
              <div>
                <label className="label" htmlFor="legs">Devre</label>
                <select className="field" id="legs" name="legs" value={legs} onChange={(e) => setLegs(Number(e.target.value))}>
                  <option value={1}>Tek devre</option>
                  <option value={2}>Çift devre</option>
                </select>
              </div>
            )}
            {format === "groups" && (
              <>
                <div>
                  <label className="label" htmlFor="group_count">Grup sayısı</label>
                  <select className="field" id="group_count" name="group_count" value={groups} onChange={(e) => setGroups(Number(e.target.value))}>
                    {[1, 2, 3, 4, 6, 8].map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="advance_per_group">Gruptan çıkan</label>
                  <select className="field" id="advance_per_group" name="advance_per_group" value={advance} onChange={(e) => setAdvance(Number(e.target.value))}>
                    {[1, 2, 3, 4].map((g) => (
                      <option key={g} value={g}>İlk {g}</option>
                    ))}
                  </select>
                </div>
              </>
            )}
          </div>

          {format !== "knockout" && (
            <fieldset>
              <legend className="label">Puanlama</legend>
              <div className="grid grid-cols-3 gap-3">
                {[
                  ["points_win", "Galibiyet", 3],
                  ["points_draw", "Beraberlik", 1],
                  ["points_loss", "Mağlubiyet", 0],
                ].map(([k, l, v]) => (
                  <div key={k as string}>
                    <label className="mb-1 block text-xs text-muted" htmlFor={k as string}>{l}</label>
                    <input className="field" id={k as string} name={k as string} type="number" min={-5} max={10} defaultValue={v as number} />
                  </div>
                ))}
              </div>
            </fieldset>
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="label" htmlFor="start_date">İlk maç günü</label>
              <input className="field" id="start_date" name="start_date" type="date" required defaultValue={defaultDate} />
            </div>
            <div>
              <label className="label" htmlFor="kickoff_time">Maç saati</label>
              <input className="field" id="kickoff_time" name="kickoff_time" type="time" required defaultValue="20:00" />
            </div>
            <div>
              <label className="label" htmlFor="team_size">Kadro</label>
              <select className="field" id="team_size" name="team_size" defaultValue="7x7">
                {["5x5", "6x6", "7x7", "8x8", "9x9", "11x11"].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>
          <p className="hint -mt-2">Turlar haftada bir oynanacak şekilde tarihlenir. Her maçın gününü, saatini ve sahasını sonradan değiştirebilirsin.</p>
        </div>
      </div>

      <div className="space-y-6">
        <div className="surface p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-bold">Katılan takımlar <span className="font-normal text-muted">{n}/{teams.length}</span></h2>
            <button type="button" className="text-sm font-semibold text-turf hover:underline" onClick={() => setSelected(n === teams.length ? new Set() : new Set(teams.map((t) => t.id)))}>
              {n === teams.length ? "Hiçbiri" : "Tümü"}
            </button>
          </div>
          <ul className="max-h-80 space-y-1 overflow-y-auto pr-1">
            {teams.map((t) => (
              <li key={t.id}>
                <label className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-chalk">
                  <input type="checkbox" name="teams" value={t.id} checked={selected.has(t.id)} onChange={() => toggle(t.id)} className="h-4 w-4 accent-[#17603F]" />
                  <TeamBadge team={t} size={24} />
                  <span className="text-sm font-medium">{t.name}</span>
                </label>
              </li>
            ))}
          </ul>
          <label className="mt-4 flex items-start gap-2.5 border-t border-line pt-4 text-sm">
            <input type="checkbox" name="shuffle" defaultChecked className="mt-0.5 h-4 w-4 accent-[#17603F]" />
            <span>
              <span className="font-semibold">Kura çek</span>
              <span className="block text-muted">Kapalıysa takımlar listedeki sırayla yerleştirilir (ilk takım 1. seri başı).</span>
            </span>
          </label>
        </div>

        <div className="rounded-[14px] bg-ink p-5 text-white">
          <p className="text-sm text-white/70">Oluşacak fikstür</p>
          <p className="mt-1 text-lg font-semibold">{summary}</p>
          <label className="mt-4 flex items-center gap-2.5 text-sm">
            <input type="checkbox" name="publish" className="h-4 w-4 accent-[#F2C230]" /> Hemen yayınla
          </label>
          <button className="btn btn-light mt-4 w-full" disabled={pending || n < 2}>
            {pending ? "Fikstür oluşturuluyor" : "Turnuvayı oluştur"}
          </button>
        </div>
      </div>
    </form>
  );
}
