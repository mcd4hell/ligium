"use client";

import { useState } from "react";
import { Minus, Plus, RotateCcw } from "lucide-react";
import { computeStandings } from "@/lib/standings";
import { TeamBadge } from "./ui";

const teams = {
  mod: { name: "Moda Rüzgârı", short: "MOD", color1: "#1B4F8F", color2: "#FFFFFF" },
  yel: { name: "Yeldeğirmeni FK", short: "YEL", color1: "#C8312B", color2: "#F4F4F4" },
  kur: { name: "Kurbağalıdere SK", short: "KUR", color1: "#0F7A5A", color2: "#F2D33C" },
  fik: { name: "Fikirtepe Yıldız", short: "FİK", color1: "#7A4B0B", color2: "#FAC147" },
  has: { name: "Hasanpaşa Gücü", short: "HAS", color1: "#8A1C3B", color2: "#E7C873" },
  kos: { name: "Koşuyolu United", short: "KOŞ", color1: "#343A49", color2: "#E9E9E9" },
};
type TeamKey = keyof typeof teams;
type Score = [number, number];

const previous: [TeamKey, TeamKey, number, number][] = [
  ["mod", "yel", 2, 1], ["kur", "fik", 1, 1], ["has", "kos", 0, 2],
  ["mod", "kur", 1, 3], ["yel", "has", 2, 2], ["fik", "kos", 3, 1],
  ["kos", "mod", 1, 1], ["fik", "yel", 0, 1], ["kur", "has", 2, 0],
];
const fixtures: [TeamKey, TeamKey][] = [["yel", "kur"], ["mod", "fik"], ["has", "kos"]];
const initialScores: Score[] = [[1, 1], [0, 0], [2, 1]];

export function LiveTableDemo() {
  const [active, selectMatch] = useState(0);
  const [scores, setScores] = useState(initialScores);
  const [home, away] = fixtures[active];
  const results = [
    ...previous.map(([h, a, hs, as], order) => ({ home: h, away: a, hs, as, order })),
    ...fixtures.map(([h, a], index) => ({ home: h, away: a, hs: scores[index][0], as: scores[index][1], order: previous.length + index })),
  ];
  const rows = computeStandings(Object.keys(teams) as TeamKey[], results, undefined, (key) => teams[key].name);

  function changeScore(side: 0 | 1, amount: number) {
    setScores((current) => current.map((score, index) => {
      if (index !== active) return score;
      const next: Score = [...score];
      next[side] = Math.max(0, Math.min(9, score[side] + amount));
      return next;
    }));
  }

  return (
    <section className="broadcast" aria-labelledby="broadcast-heading">
      <header className="broadcast-header">
        <div>
          <h2 id="broadcast-heading">Maç merkezi</h2>
          <p>Örnek maçlar · 4. hafta</p>
        </div>
        <button type="button" className="broadcast-reset" onClick={() => setScores(initialScores)} disabled={scores === initialScores}>
          <RotateCcw size={15} aria-hidden /> Sıfırla
        </button>
      </header>
      <div className="broadcast-fixtures" role="group" aria-label="Örnek maç seç">
        {fixtures.map(([h, a], index) => (
          <button key={h} type="button" aria-pressed={index === active} aria-label={`${teams[h].name} – ${teams[a].name}`} onClick={() => selectMatch(index)}>
            <span>{teams[h].short}</span><strong>{scores[index].join("–")}</strong><span>{teams[a].short}</span>
          </button>
        ))}
      </div>
      <div className="broadcast-body">
        <div className="broadcast-pitch">
          <div className="broadcast-lines" aria-hidden="true"><i /><i /></div>
          <div className="broadcast-score">
            {[home, away].map((key, index) => (
              <div key={key} className="broadcast-team">
                <TeamBadge team={teams[key]} size={49} />
                <span className="broadcast-team-name">{teams[key].name}</span>
                <div className="broadcast-stepper">
                  <button type="button" aria-label={`${teams[key].name} golü azalt`} disabled={scores[active][index] === 0} onClick={() => changeScore(index === 0 ? 0 : 1, -1)}><Minus size={16} aria-hidden /></button>
                  <output className="display tnum" aria-label={`${teams[key].name} skoru`}>{scores[active][index]}</output>
                  <button type="button" aria-label={`${teams[key].name} golü artır`} disabled={scores[active][index] === 9} onClick={() => changeScore(index === 0 ? 0 : 1, 1)}><Plus size={16} aria-hidden /></button>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="broadcast-standings">
          <h3>Puan durumu</h3>
          <div className="broadcast-row broadcast-column-labels" aria-hidden="true"><span>#</span><span>Takım</span><span>Av</span><span>P</span></div>
          <ol aria-live="polite" aria-label="Puan durumu">
            {rows.map((row, index) => (
              <li key={row.key} className="broadcast-row">
                <span>{index + 1}</span>
                <span className="broadcast-club"><TeamBadge team={teams[row.key]} size={21} /> <span>{teams[row.key].name}</span></span>
                <span>{row.gd > 0 ? "+" : ""}{row.gd}</span>
                <strong>{row.pts}</strong>
              </li>
            ))}
          </ol>
        </div>
      </div>
      <p className="broadcast-caption">Bir maç seç ve skoru değiştir. Puan durumu anında güncellenir.</p>
    </section>
  );
}
