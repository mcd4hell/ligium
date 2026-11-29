export type League = {
  id: number;
  owner_id: number;
  slug: string;
  name: string;
  short: string;
  city: string;
  founded: number | null;
  description: string;
  organizer: string;
  color: string;
  published: number;
  created_at: string;
};

export type Venue = { id: number; league_id: number; name: string };

export type Team = {
  id: number;
  league_id: number;
  slug: string;
  name: string;
  short: string;
  color1: string;
  color2: string;
};

export type Player = {
  id: number;
  league_id: number;
  team_id: number | null;
  name: string;
  number: number | null;
  position: "GK" | "DF" | "MF" | "FW";
  birth_year: number | null;
  photo: string | null;
};

export type Tournament = {
  id: number;
  league_id: number;
  slug: string;
  name: string;
  format: "league" | "knockout" | "groups";
  team_size: string;
  legs: number;
  points_win: number;
  points_draw: number;
  points_loss: number;
  group_count: number;
  advance_per_group: number;
  start_date: string;
  kickoff_time: string;
  status: "draft" | "published" | "finished";
  created_at: string;
};

export type Match = {
  id: number;
  tournament_id: number;
  stage: "league" | "group" | "ko";
  round: number;
  group_label: string | null;
  ko_size: number | null;
  ko_slot: number | null;
  home_team_id: number | null;
  away_team_id: number | null;
  home_score: number | null;
  away_score: number | null;
  home_pen: number | null;
  away_pen: number | null;
  kickoff: string | null;
  venue_id: number | null;
  status: "scheduled" | "finished";
  notes: string;
};

export type MatchEvent = {
  id: number;
  match_id: number;
  team_id: number | null;
  player_id: number | null;
  assist_id: number | null;
  type: "goal" | "own_goal" | "penalty_goal" | "yellow" | "red";
  minute: number | null;
};

export type TeamLite = Pick<Team, "id" | "slug" | "name" | "short" | "color1" | "color2">;
