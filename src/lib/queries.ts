import { all, get } from "./db";
import { computeStandings } from "./standings";
import type { League, Match, MatchEvent, Player, Team, TeamLite, Tournament, Venue } from "./types";

export type MatchView = Match & { home: TeamLite | null; away: TeamLite | null; venue: string | null };

const TEAM_COLS = "id, slug, name, short, color1, color2";

export function leagueBySlug(slug: string, viewerId?: number | null): League | undefined {
  const l = get<League>("SELECT * FROM leagues WHERE slug = ?", slug);
  if (!l) return undefined;
  if (!l.published && l.owner_id !== viewerId) return undefined;
  return l;
}

export function leagueById(id: number) {
  return get<League>("SELECT * FROM leagues WHERE id = ?", id);
}

export type LeagueCard = League & { teams: number; tournaments: number; played: number; last_match: string | null };

export function publicLeagues(q = ""): LeagueCard[] {
  const like = `%${q.trim()}%`;
  return all<LeagueCard>(
    `SELECT l.*,
      (SELECT COUNT(*) FROM teams t WHERE t.league_id = l.id) AS teams,
      (SELECT COUNT(*) FROM tournaments t WHERE t.league_id = l.id AND t.status != 'draft') AS tournaments,
      (SELECT COUNT(*) FROM matches m JOIN tournaments t ON t.id = m.tournament_id
         WHERE t.league_id = l.id AND m.status = 'finished' AND m.home_team_id IS NOT NULL AND m.away_team_id IS NOT NULL) AS played,
      (SELECT MAX(m.kickoff) FROM matches m JOIN tournaments t ON t.id = m.tournament_id
         WHERE t.league_id = l.id AND m.status = 'finished') AS last_match
     FROM leagues l
     WHERE l.published = 1 AND (l.name LIKE ? OR l.city LIKE ?)
     ORDER BY last_match DESC NULLS LAST, l.created_at DESC
     LIMIT 60`,
    like,
    like,
  );
}

export function leaguesOfOwner(ownerId: number): LeagueCard[] {
  return all<LeagueCard>(
    `SELECT l.*,
      (SELECT COUNT(*) FROM teams t WHERE t.league_id = l.id) AS teams,
      (SELECT COUNT(*) FROM tournaments t WHERE t.league_id = l.id) AS tournaments,
      (SELECT COUNT(*) FROM matches m JOIN tournaments t ON t.id = m.tournament_id
         WHERE t.league_id = l.id AND m.status = 'finished' AND m.home_team_id IS NOT NULL AND m.away_team_id IS NOT NULL) AS played,
      NULL AS last_match
     FROM leagues l WHERE l.owner_id = ? ORDER BY l.created_at DESC`,
    ownerId,
  );
}

export function teamsOfLeague(leagueId: number): Team[] {
  return all<Team>("SELECT * FROM teams WHERE league_id = ? ORDER BY name COLLATE NOCASE", leagueId);
}

export function venuesOfLeague(leagueId: number): Venue[] {
  return all<Venue>("SELECT * FROM venues WHERE league_id = ? ORDER BY id", leagueId);
}

export type TournamentCard = Tournament & { teams: number; total: number; played: number; last_match: string | null };

export function tournamentsOfLeague(leagueId: number, includeDrafts = false): TournamentCard[] {
  return all<TournamentCard>(
    `SELECT t.*,
      (SELECT COUNT(*) FROM tournament_teams x WHERE x.tournament_id = t.id) AS teams,
      (SELECT COUNT(*) FROM matches m WHERE m.tournament_id = t.id AND m.home_team_id IS NOT NULL AND m.away_team_id IS NOT NULL) AS total,
      (SELECT COUNT(*) FROM matches m WHERE m.tournament_id = t.id AND m.status = 'finished' AND m.home_team_id IS NOT NULL AND m.away_team_id IS NOT NULL) AS played,
      (SELECT MAX(kickoff) FROM matches m WHERE m.tournament_id = t.id AND m.status = 'finished') AS last_match
     FROM tournaments t WHERE t.league_id = ? ${includeDrafts ? "" : "AND t.status != 'draft'"}
     ORDER BY t.start_date DESC, t.id DESC`,
    leagueId,
  );
}

export function tournamentBySlug(leagueId: number, slug: string, includeDraft = false) {
  const t = get<Tournament>("SELECT * FROM tournaments WHERE league_id = ? AND slug = ?", leagueId, slug);
  if (!t || (t.status === "draft" && !includeDraft)) return undefined;
  return t;
}

export function tournamentById(id: number) {
  return get<Tournament>("SELECT * FROM tournaments WHERE id = ?", id);
}

function attach(matches: Match[], leagueId: number): MatchView[] {
  const teams = new Map(all<TeamLite>(`SELECT ${TEAM_COLS} FROM teams WHERE league_id = ?`, leagueId).map((t) => [t.id, t]));
  const venues = new Map(venuesOfLeague(leagueId).map((v) => [v.id, v.name]));
  return matches.map((m) => ({
    ...m,
    home: m.home_team_id ? teams.get(m.home_team_id) ?? null : null,
    away: m.away_team_id ? teams.get(m.away_team_id) ?? null : null,
    venue: m.venue_id ? venues.get(m.venue_id) ?? null : null,
  }));
}

export function matchesOfTournament(t: Tournament): MatchView[] {
  return attach(
    all<Match>("SELECT * FROM matches WHERE tournament_id = ? ORDER BY round, kickoff, ko_slot, id", t.id),
    t.league_id,
  );
}

export function realMatches(ms: MatchView[]) {
  return ms.filter((m) => !(m.stage === "ko" && m.status === "finished" && (!m.home_team_id || !m.away_team_id)));
}

export function matchById(id: number) {
  const m = get<Match>("SELECT * FROM matches WHERE id = ?", id);
  if (!m) return undefined;
  const t = tournamentById(m.tournament_id)!;
  return { match: attach([m], t.league_id)[0], tournament: t };
}

export type EventView = MatchEvent & { player_name: string | null; assist_name: string | null };

export function eventsOfMatch(matchId: number): EventView[] {
  return all<EventView>(
    `SELECT e.*, p.name AS player_name, a.name AS assist_name
     FROM match_events e
     LEFT JOIN players p ON p.id = e.player_id
     LEFT JOIN players a ON a.id = e.assist_id
     WHERE e.match_id = ? ORDER BY e.minute IS NULL, e.minute, e.id`,
    matchId,
  );
}

export function teamBySlug(leagueId: number, slug: string) {
  return get<Team>("SELECT * FROM teams WHERE league_id = ? AND slug = ?", leagueId, slug);
}

export function playersOfTeam(teamId: number) {
  return all<Player>(
    "SELECT * FROM players WHERE team_id = ? ORDER BY CASE position WHEN 'GK' THEN 0 WHEN 'DF' THEN 1 WHEN 'MF' THEN 2 ELSE 3 END, number IS NULL, number, name",
    teamId,
  );
}

export function matchesOfTeam(team: Team, publicOnly = true): (MatchView & { tournament_name: string; tournament_slug: string })[] {
  const rows = all<Match & { tournament_name: string; tournament_slug: string }>(
    `SELECT m.*, t.name AS tournament_name, t.slug AS tournament_slug FROM matches m JOIN tournaments t ON t.id = m.tournament_id
     WHERE (m.home_team_id = ? OR m.away_team_id = ?) AND m.home_team_id IS NOT NULL AND m.away_team_id IS NOT NULL
     ${publicOnly ? "AND t.status != 'draft'" : ""}
     ORDER BY m.kickoff`,
    team.id,
    team.id,
  );
  const views = attach(rows, team.league_id);
  return views.map((v, i) => ({ ...v, tournament_name: rows[i].tournament_name, tournament_slug: rows[i].tournament_slug }));
}

export function tournamentsOfTeam(teamId: number) {
  return all<Tournament>(
    `SELECT t.* FROM tournaments t JOIN tournament_teams x ON x.tournament_id = t.id WHERE x.team_id = ? AND t.status != 'draft' ORDER BY t.start_date DESC`,
    teamId,
  );
}

export function recentResults(leagueId: number, limit = 6) {
  const rows = all<Match & { tournament_name: string; tournament_slug: string }>(
    `SELECT m.*, t.name AS tournament_name, t.slug AS tournament_slug FROM matches m JOIN tournaments t ON t.id = m.tournament_id
     WHERE t.league_id = ? AND t.status != 'draft' AND m.status = 'finished' AND m.home_team_id IS NOT NULL AND m.away_team_id IS NOT NULL
     ORDER BY m.kickoff DESC, m.id DESC LIMIT ?`,
    leagueId,
    limit,
  );
  const views = attach(rows, leagueId);
  return views.map((v, i) => ({ ...v, tournament_name: rows[i].tournament_name, tournament_slug: rows[i].tournament_slug }));
}

export function leagueStanding(t: Tournament, matches: MatchView[]) {
  const teamIds = all<{ team_id: number }>("SELECT team_id FROM tournament_teams WHERE tournament_id = ? ORDER BY seed", t.id).map((x) => x.team_id);
  const names = new Map(matches.flatMap((m) => [m.home, m.away]).filter(Boolean).map((x) => [x!.id, x!.name]));
  const res = matches
    .filter((m) => m.stage === "league" && m.status === "finished")
    .map((m) => ({ home: m.home_team_id!, away: m.away_team_id!, hs: m.home_score, as: m.away_score, order: m.kickoff ?? "" }));
  return computeStandings(teamIds, res, { win: t.points_win, draw: t.points_draw, loss: t.points_loss }, (k) => names.get(k) ?? "");
}

export type LeaderRow = { player_id: number; name: string; team_id: number | null; value: number };

export function tournamentLeaders(tid: number) {
  const base = (types: string, col: "player_id" | "assist_id" = "player_id") =>
    all<LeaderRow>(
      `SELECT p.id AS player_id, p.name, e.team_id, COUNT(*) AS value
       FROM match_events e JOIN matches m ON m.id = e.match_id JOIN players p ON p.id = e.${col}
       WHERE m.tournament_id = ? AND e.type IN (${types})
       GROUP BY p.id, e.team_id ORDER BY value DESC, p.name LIMIT 10`,
      tid,
    );
  return {
    scorers: base("'goal','penalty_goal'"),
    assists: base("'goal','penalty_goal'", "assist_id"),
    yellows: base("'yellow'"),
    reds: base("'red'"),
  };
}

export function teamPlayerStats(teamId: number) {
  return all<{ player_id: number; goals: number; assists: number; yellows: number; reds: number }>(
    `SELECT p.id AS player_id,
       SUM(CASE WHEN e.player_id = p.id AND e.type IN ('goal','penalty_goal') THEN 1 ELSE 0 END) AS goals,
       SUM(CASE WHEN e.assist_id = p.id THEN 1 ELSE 0 END) AS assists,
       SUM(CASE WHEN e.player_id = p.id AND e.type = 'yellow' THEN 1 ELSE 0 END) AS yellows,
       SUM(CASE WHEN e.player_id = p.id AND e.type = 'red' THEN 1 ELSE 0 END) AS reds
     FROM players p LEFT JOIN match_events e ON (e.player_id = p.id OR e.assist_id = p.id)
     WHERE p.team_id = ? GROUP BY p.id`,
    teamId,
  );
}

export function teamLite(id: number | null | undefined) {
  if (!id) return null;
  return get<TeamLite>(`SELECT ${TEAM_COLS} FROM teams WHERE id = ?`, id) ?? null;
}

export function siteStats() {
  return get<{ leagues: number; teams: number; matches: number }>(
    `SELECT (SELECT COUNT(*) FROM leagues WHERE published = 1) AS leagues,
            (SELECT COUNT(*) FROM teams) AS teams,
            (SELECT COUNT(*) FROM matches WHERE status = 'finished' AND home_team_id IS NOT NULL AND away_team_id IS NOT NULL) AS matches`,
  )!;
}
