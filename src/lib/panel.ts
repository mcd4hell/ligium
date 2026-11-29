import { notFound } from "next/navigation";
import { requireUser } from "./auth";
import { get } from "./db";
import type { League, Match, Team, Tournament } from "./types";

export async function ownedLeague(id: number | string) {
  const user = await requireUser();
  const l = get<League>("SELECT * FROM leagues WHERE id = ?", Number(id));
  if (!l || l.owner_id !== user.id) notFound();
  return l;
}

export async function ownedTeam(leagueId: string, teamId: string) {
  const league = await ownedLeague(leagueId);
  const team = get<Team>("SELECT * FROM teams WHERE id = ? AND league_id = ?", Number(teamId), league.id);
  if (!team) notFound();
  return { league, team };
}

export async function ownedTournament(id: string) {
  const t = get<Tournament>("SELECT * FROM tournaments WHERE id = ?", Number(id));
  if (!t) notFound();
  const league = await ownedLeague(t.league_id);
  return { league, tournament: t };
}

export async function ownedMatch(id: string) {
  const m = get<Match>("SELECT * FROM matches WHERE id = ?", Number(id));
  if (!m) notFound();
  const r = await ownedTournament(String(m.tournament_id));
  return { ...r, match: m };
}
