"use client";

import { useState } from "react";
import { addEvent } from "@/app/actions/panel";
import { Submit } from "./panel-ui";

type P = { id: number; name: string; number: number | null };
type Side = { id: number; name: string; players: P[] };

const TYPES = [
  ["goal", "Gol"],
  ["penalty_goal", "Penaltı golü"],
  ["own_goal", "Kendi kalesine gol"],
  ["yellow", "Sarı kart"],
  ["red", "Kırmızı kart"],
] as const;

export function EventForm({ matchId, home, away }: { matchId: number; home: Side; away: Side }) {
  const [teamId, setTeamId] = useState(home.id);
  const [type, setType] = useState<string>("goal");
  const team = teamId === home.id ? home : away;
  const label = (p: P) => `${p.number != null ? `${p.number}. ` : ""}${p.name}`;

  return (
    <form action={addEvent} className="space-y-4">
      <input type="hidden" name="match_id" value={matchId} />
      <fieldset>
        <legend className="label">Olay</legend>
        <div className="flex flex-wrap gap-1.5">
          {TYPES.map(([v, l]) => (
            <label key={v} className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm font-medium has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-turf ${type === v ? "border-ink bg-ink text-white" : "border-line-2 bg-white hover:border-ink-2"}`}>
              <input type="radio" name="type" value={v} checked={type === v} onChange={() => setType(v)} className="sr-only" />
              {l}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="label">{type === "own_goal" ? "Kendi kalesine atan oyuncunun takımı" : "Takım"}</legend>
        <div className="grid grid-cols-2 gap-2">
          {[home, away].map((s) => (
            <label key={s.id} className={`cursor-pointer truncate rounded-lg border px-3 py-2.5 text-sm font-semibold has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-turf ${teamId === s.id ? "border-turf bg-turf-soft" : "border-line-2 bg-white"}`}>
              <input type="radio" name="team_id" value={s.id} checked={teamId === s.id} onChange={() => setTeamId(s.id)} className="sr-only" />
              {s.name}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_6rem]">
        <div>
          <label className="label" htmlFor="player_id">Oyuncu</label>
          <select key={`p-${teamId}`} className="field" id="player_id" name="player_id" defaultValue="">
            <option value="">Belirtilmedi</option>
            {team.players.map((p) => (
              <option key={p.id} value={p.id}>{label(p)}</option>
            ))}
          </select>
        </div>
        {type === "goal" ? (
          <div>
            <label className="label" htmlFor="assist_id">Asist</label>
            <select key={`a-${teamId}`} className="field" id="assist_id" name="assist_id" defaultValue="">
              <option value="">Yok</option>
              {team.players.map((p) => (
                <option key={p.id} value={p.id}>{label(p)}</option>
              ))}
            </select>
          </div>
        ) : (
          <div className="hidden sm:block" />
        )}
        <div>
          <label className="label" htmlFor="minute">Dakika</label>
          <input className="field" id="minute" name="minute" type="number" min={0} max={150} />
        </div>
      </div>
      {["goal", "penalty_goal", "own_goal"].includes(type) && (
        <label className="flex items-center gap-2 text-sm text-ink-2">
          <input type="checkbox" name="sync_score" defaultChecked className="h-4 w-4 accent-[#17603F]" />
          Skoru girilen gollere göre güncelle ve maçı bitmiş say
        </label>
      )}
      <Submit pendingText="Ekleniyor">Olayı ekle</Submit>
    </form>
  );
}
