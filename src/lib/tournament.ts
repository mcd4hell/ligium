import { all, get, run, tx } from "./db";
import { addDays, slugify } from "./format";
import { distributeGroups, GROUP_LETTERS, knockoutFirstRound, roundRobin, shuffle } from "./fixtures";
import { computeStandings } from "./standings";
import type { Match, Tournament } from "./types";

export type CreateTournamentInput = {
  leagueId: number;
  name: string;
  format: "league" | "knockout" | "groups";
  teamIds: number[];
  legs: number;
  pointsWin: number;
  pointsDraw: number;
  pointsLoss: number;
  groupCount: number;
  advancePerGroup: number;
  startDate: string;
  kickoffTime: string;
  teamSize: string;
  shuffleTeams: boolean;
  status?: "draft" | "published";
  rand?: () => number;
};

function uniqueTournamentSlug(leagueId: number, name: string) {
  const base = slugify(name);
  let slug = base;
  let i = 2;
  while (slug === "takim" || get("SELECT id FROM tournaments WHERE league_id = ? AND slug = ?", leagueId, slug)) {
    slug = `${base}-${i++}`;
  }
  return slug;
}

function venueCycler(leagueId: number) {
  const venues = all<{ id: number }>("SELECT id FROM venues WHERE league_id = ? ORDER BY id", leagueId).map((v) => v.id);
  return (i: number) => (venues.length ? venues[i % venues.length] : null);
}

function insertMatch(m: Partial<Match> & { tournament_id: number; stage: Match["stage"] }) {
  return run(
    `INSERT INTO matches (tournament_id, stage, round, group_label, ko_size, ko_slot, home_team_id, away_team_id, kickoff, venue_id, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    m.tournament_id,
    m.stage,
    m.round ?? 1,
    m.group_label ?? null,
    m.ko_size ?? null,
    m.ko_slot ?? null,
    m.home_team_id ?? null,
    m.away_team_id ?? null,
    m.kickoff ?? null,
    m.venue_id ?? null,
    m.status ?? "scheduled",
  ).id;
}

/** Creates every knockout match (later rounds empty) starting at `firstRound`. Byes are stored as finished one-team matches. */
function buildKnockout(tid: number, leagueId: number, seeded: number[], baseDate: string, time: string, firstRound: number) {
  const { size, pairs } = knockoutFirstRound(seeded);
  const venue = venueCycler(leagueId);
  let roundSize = size;
  let roundIdx = 0;
  while (roundSize >= 2) {
    const date = addDays(baseDate, roundIdx * 7);
    const count = roundSize / 2;
    for (let slot = 0; slot < count; slot++) {
      const pair = roundIdx === 0 ? pairs[slot] : [null, null];
      const isBye = roundIdx === 0 && (pair[0] === null || pair[1] === null);
      insertMatch({
        tournament_id: tid,
        stage: "ko",
        round: firstRound + roundIdx,
        ko_size: roundSize,
        ko_slot: slot,
        home_team_id: pair[0],
        away_team_id: pair[1],
        kickoff: `${date}T${time}`,
        venue_id: venue(slot),
        status: isBye ? "finished" : "scheduled",
      });
    }
    roundSize /= 2;
    roundIdx++;
  }
  syncKnockout(tid);
}

export function createTournament(input: CreateTournamentInput): { id: number; slug: string } {
  return tx(() => {
    const slug = uniqueTournamentSlug(input.leagueId, input.name);
    const tid = run(
      `INSERT INTO tournaments (league_id, slug, name, format, team_size, legs, points_win, points_draw, points_loss, group_count, advance_per_group, start_date, kickoff_time, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      input.leagueId, slug, input.name, input.format, input.teamSize, input.legs,
      input.pointsWin, input.pointsDraw, input.pointsLoss, input.groupCount, input.advancePerGroup,
      input.startDate, input.kickoffTime, input.status ?? "draft",
    ).id;

    const teams = input.shuffleTeams ? shuffle(input.teamIds, input.rand) : input.teamIds;
    const venue = venueCycler(input.leagueId);

    if (input.format === "league") {
      teams.forEach((t, i) => run("INSERT INTO tournament_teams (tournament_id, team_id, seed) VALUES (?, ?, ?)", tid, t, i + 1));
      roundRobin(teams, input.legs).forEach((round, r) => {
        const date = addDays(input.startDate, r * 7);
        round.forEach(([h, a], i) =>
          insertMatch({ tournament_id: tid, stage: "league", round: r + 1, home_team_id: h, away_team_id: a, kickoff: `${date}T${input.kickoffTime}`, venue_id: venue(i) }),
        );
      });
    } else if (input.format === "knockout") {
      teams.forEach((t, i) => run("INSERT INTO tournament_teams (tournament_id, team_id, seed) VALUES (?, ?, ?)", tid, t, i + 1));
      buildKnockout(tid, input.leagueId, teams, input.startDate, input.kickoffTime, 1);
    } else {
      const groups = distributeGroups(teams, input.groupCount);
      groups.forEach((g, gi) => {
        const label = GROUP_LETTERS[gi];
        g.forEach((t, i) => run("INSERT INTO tournament_teams (tournament_id, team_id, group_label, seed) VALUES (?, ?, ?, ?)", tid, t, label, i + 1));
        roundRobin(g, input.legs).forEach((round, r) => {
          const date = addDays(input.startDate, r * 7);
          round.forEach(([h, a], i) =>
            insertMatch({ tournament_id: tid, stage: "group", group_label: label, round: r + 1, home_team_id: h, away_team_id: a, kickoff: `${date}T${input.kickoffTime}`, venue_id: venue(gi * 4 + i) }),
          );
        });
      });
    }
    return { id: tid, slug };
  });
}

export function matchWinner(m: Pick<Match, "status" | "home_team_id" | "away_team_id" | "home_score" | "away_score" | "home_pen" | "away_pen">): number | null {
  if (m.status !== "finished") return null;
  if (m.home_team_id && !m.away_team_id) return m.home_team_id;
  if (m.away_team_id && !m.home_team_id) return m.away_team_id;
  if (m.home_score == null || m.away_score == null) return null;
  if (m.home_score > m.away_score) return m.home_team_id;
  if (m.away_score > m.home_score) return m.away_team_id;
  if (m.home_pen == null || m.away_pen == null || m.home_pen === m.away_pen) return null;
  return m.home_pen > m.away_pen ? m.home_team_id : m.away_team_id;
}

/** Re-derives later knockout rounds from earlier results. Safe to call after any edit. */
export function syncKnockout(tid: number) {
  const ko = all<Match>("SELECT * FROM matches WHERE tournament_id = ? AND stage = 'ko' ORDER BY ko_size DESC, ko_slot", tid);
  if (!ko.length) return;
  const bySize = new Map<number, Match[]>();
  for (const m of ko) {
    const s = m.ko_size ?? 0;
    if (!bySize.has(s)) bySize.set(s, []);
    bySize.get(s)!.push(m);
  }
  const sizes = [...bySize.keys()].sort((a, b) => b - a);
  for (let i = 1; i < sizes.length; i++) {
    const prev = bySize.get(sizes[i - 1])!;
    const cur = bySize.get(sizes[i])!;
    for (const m of cur) {
      const slot = m.ko_slot ?? 0;
      const h = prev.find((p) => p.ko_slot === slot * 2);
      const a = prev.find((p) => p.ko_slot === slot * 2 + 1);
      const home = h ? matchWinner(h) : null;
      const away = a ? matchWinner(a) : null;
      if (home !== m.home_team_id || away !== m.away_team_id) {
        run("UPDATE matches SET home_team_id = ?, away_team_id = ? WHERE id = ?", home, away, m.id);
        m.home_team_id = home;
        m.away_team_id = away;
        // A changed pairing invalidates a result that was entered for the old pairing.
        if (m.status === "finished") {
          run("UPDATE matches SET status = 'scheduled', home_score = NULL, away_score = NULL, home_pen = NULL, away_pen = NULL WHERE id = ?", m.id);
          run("DELETE FROM match_events WHERE match_id = ?", m.id);
          m.status = "scheduled";
          m.home_score = m.away_score = m.home_pen = m.away_pen = null;
        }
      }
    }
  }
}

export function groupStandings(t: Tournament) {
  const tt = all<{ team_id: number; group_label: string; name: string }>(
    `SELECT tt.team_id, tt.group_label, te.name FROM tournament_teams tt JOIN teams te ON te.id = tt.team_id WHERE tt.tournament_id = ? ORDER BY tt.group_label, tt.seed`,
    t.id,
  );
  const matches = all<Match>("SELECT * FROM matches WHERE tournament_id = ? AND stage = 'group'", t.id);
  const names = new Map(tt.map((x) => [x.team_id, x.name]));
  const labels = [...new Set(tt.map((x) => x.group_label))];
  return labels.map((label) => {
    const keys = tt.filter((x) => x.group_label === label).map((x) => x.team_id);
    const res = matches
      .filter((m) => m.group_label === label && m.status === "finished")
      .map((m) => ({ home: m.home_team_id!, away: m.away_team_id!, hs: m.home_score, as: m.away_score, order: m.kickoff ?? "" }));
    const total = matches.filter((m) => m.group_label === label).length;
    const played = matches.filter((m) => m.group_label === label && m.status === "finished").length;
    return {
      label,
      rows: computeStandings(keys, res, { win: t.points_win, draw: t.points_draw, loss: t.points_loss }, (k) => names.get(k) ?? ""),
      complete: total > 0 && played === total,
    };
  });
}

export function hasPlayoff(tid: number) {
  return !!get("SELECT id FROM matches WHERE tournament_id = ? AND stage = 'ko' LIMIT 1", tid);
}

export function generatePlayoff(t: Tournament) {
  if (t.format !== "groups" || hasPlayoff(t.id)) return;
  const groups = groupStandings(t);
  const seeded: number[] = [];
  for (let pos = 0; pos < t.advance_per_group; pos++) {
    for (const g of groups) {
      const row = g.rows[pos];
      if (row) seeded.push(row.key);
    }
  }
  if (seeded.length < 2) return;
  const last = get<{ k: string; r: number }>(
    "SELECT MAX(kickoff) AS k, MAX(round) AS r FROM matches WHERE tournament_id = ? AND stage = 'group'",
    t.id,
  );
  const base = last?.k ? addDays(last.k.slice(0, 10), 7) : t.start_date;
  tx(() => buildKnockout(t.id, t.league_id, seeded, base, t.kickoff_time, (last?.r ?? 0) + 1));
}

export function deletePlayoff(tid: number) {
  run("DELETE FROM matches WHERE tournament_id = ? AND stage = 'ko'", tid);
}
