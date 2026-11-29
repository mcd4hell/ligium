import type { BracketRound, BracketSide } from "@/components/football";
import { fmtDayMonth, fmtTime, koRoundName } from "./format";
import type { MatchView } from "./queries";
import { matchWinner } from "./tournament";
import type { TeamLite } from "./types";

export function bracketFromMatches(matches: MatchView[], hrefFor: (m: MatchView) => string): BracketRound[] {
  const ko = matches.filter((m) => m.stage === "ko");
  const sizes = [...new Set(ko.map((m) => m.ko_size ?? 0))].sort((a, b) => b - a);
  return sizes.map((size) => ({
    title: koRoundName(size),
    matches: ko
      .filter((m) => m.ko_size === size)
      .sort((a, b) => (a.ko_slot ?? 0) - (b.ko_slot ?? 0))
      .map((m) => {
        const bye = m.status === "finished" && (!m.home || !m.away);
        const winner = matchWinner(m);
        const side = (t: TeamLite | null, score: number | null, pen: number | null): BracketSide =>
          t
            ? { name: t.name, short: t.short, color1: t.color1, color2: t.color2, score: bye ? null : score, pen, winner: winner === t.id }
            : { name: bye ? "Bay" : "Belirlenecek", placeholder: true };
        return {
          key: m.id,
          href: bye || (!m.home && !m.away) ? undefined : hrefFor(m),
          bye,
          date: bye ? "Bay geçer" : m.kickoff ? `${fmtDayMonth(m.kickoff)} ${fmtTime(m.kickoff)}` : null,
          home: side(m.home, m.home_score, m.home_pen),
          away: side(m.away, m.away_score, m.away_pen),
        };
      }),
  }));
}

export function teamMap(matches: MatchView[]): Record<number, TeamLite> {
  const out: Record<number, TeamLite> = {};
  for (const m of matches) {
    if (m.home) out[m.home.id] = m.home;
    if (m.away) out[m.away.id] = m.away;
  }
  return out;
}

export function groupBy<T, K extends string | number>(arr: T[], key: (t: T) => K): Map<K, T[]> {
  const m = new Map<K, T[]>();
  for (const x of arr) {
    const k = key(x);
    if (!m.has(k)) m.set(k, []);
    m.get(k)!.push(x);
  }
  return m;
}
