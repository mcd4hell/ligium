import type { DatabaseSync } from "node:sqlite";
import { all, run } from "./db";
import { addDays, slugify } from "./format";
import { mulberry32 } from "./fixtures";
import { hashPassword, randomToken } from "./password";
import { createTournament, syncKnockout } from "./tournament";
import type { Match } from "./types";

// Fictional demo data. Teams, players and venues are invented.
const TEAMS: [string, string, string, string][] = [
  ["Moda Rüzgârı", "MOD", "#1B4F8F", "#FFFFFF"],
  ["Yeldeğirmeni FK", "YEL", "#C8312B", "#F4F4F4"],
  ["Kurbağalıdere SK", "KUR", "#0F7A5A", "#F2D33C"],
  ["Acıbadem Gençlik", "ACI", "#6B2D8A", "#FFFFFF"],
  ["Fikirtepe Yıldız", "FİK", "#E8A317", "#14213D"],
  ["Koşuyolu United", "KOŞ", "#2B2B2B", "#E9E9E9"],
  ["Hasanpaşa Gücü", "HAS", "#8A1C3B", "#E7C873"],
  ["Rasimpaşa Atletik", "RAS", "#2A9BD6", "#0E2A47"],
];

const FIRST = ["Emre", "Burak", "Can", "Mert", "Kerem", "Onur", "Serkan", "Tolga", "Barış", "Okan", "Uğur", "Deniz", "Efe", "Arda", "Yusuf", "Kaan", "Ozan", "Selim", "Hakan", "Murat", "Cem", "Volkan", "Eren", "Batuhan", "Alper", "Furkan", "Sinan", "Koray", "Tuna", "Berk", "İlker", "Oğuz", "Taner", "Gökhan", "Erdem", "Halil"];
const LAST = ["Yılmaz", "Kaya", "Demir", "Şahin", "Çelik", "Yıldız", "Aydın", "Öztürk", "Arslan", "Doğan", "Kılıç", "Aslan", "Çetin", "Kara", "Koç", "Kurt", "Özdemir", "Şimşek", "Polat", "Erdoğan", "Güneş", "Aksoy", "Tekin", "Bulut", "Korkmaz", "Ünal", "Uçar", "Taş", "Bozkurt", "Avcı", "Sarı", "Ateş", "Gür", "Yavuz", "Turan", "Keskin"];
const POSITIONS: ("GK" | "DF" | "MF" | "FW")[] = ["GK", "GK", "DF", "DF", "DF", "DF", "MF", "MF", "MF", "MF", "FW", "FW", "FW"];

export function seedDemo(_conn: DatabaseSync) {
  const rand = mulberry32(20261108);
  const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];

  _conn.exec("BEGIN");
  try {
    const owner = run(
      "INSERT INTO users (email, name, password_hash) VALUES (?, ?, ?)",
      "demo@ligium.local",
      "Ligium Demo",
      hashPassword(randomToken()),
    ).id;

    const league = run(
      `INSERT INTO leagues (owner_id, slug, name, short, city, founded, description, organizer, color, published)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      owner,
      "kadikoy-aksam-ligi",
      "Kadıköy Akşam Ligi",
      "KAL",
      "İstanbul",
      2024,
      "Hafta içi akşamları ve hafta sonu oynanan 7'ye 7 amatör lig. Bu bir demo ligdir: takımlar, oyuncular ve sahalar hayal ürünüdür, sonuçlar otomatik üretilmiştir.",
      "Ligium Demo",
      "#17603F",
    ).id;

    ["Moda Sahil Halı Saha", "Feneryolu Spor Tesisi", "Göztepe Park Sahası", "Kalamış Kapalı Saha"].forEach((v) =>
      run("INSERT INTO venues (league_id, name) VALUES (?, ?)", league, v),
    );

    const usedNames = new Set<string>();
    const teamIds: number[] = [];
    for (const [name, short, c1, c2] of TEAMS) {
      const slug = slugify(name);
      const tid = run("INSERT INTO teams (league_id, slug, name, short, color1, color2) VALUES (?, ?, ?, ?, ?, ?)", league, slug, name, short, c1, c2).id;
      teamIds.push(tid);
      const numbers = new Set<number>();
      POSITIONS.forEach((pos, i) => {
        let n: string;
        do n = `${pick(FIRST)} ${pick(LAST)}`;
        while (usedNames.has(n));
        usedNames.add(n);
        let num = pos === "GK" ? (i === 0 ? 1 : 12) : 2 + Math.floor(rand() * 28);
        while (numbers.has(num)) num++;
        numbers.add(num);
        run(
          "INSERT INTO players (league_id, team_id, name, number, position, birth_year) VALUES (?, ?, ?, ?, ?, ?)",
          league, tid, n, num, pos, 1986 + Math.floor(rand() * 19),
        );
      });
    }

    // Dates relative to "now" so the demo always looks alive.
    const now = new Date();
    const today = now.toISOString().slice(0, 10);
    const dow = now.getUTCDay(); // 0 Sun..6 Sat
    const lastSat = addDays(today, -((dow + 1) % 7));
    const nowIso = now.toISOString().slice(0, 16);

    const champ = createTournament({
      leagueId: league, name: "Sonbahar Ligi " + lastSat.slice(0, 4), format: "league", teamIds, legs: 1,
      pointsWin: 3, pointsDraw: 1, pointsLoss: 0, groupCount: 2, advancePerGroup: 2,
      startDate: addDays(lastSat, -35), kickoffTime: "19:30", teamSize: "7x7", shuffleTeams: true, status: "published", rand,
    });
    const cup = createTournament({
      leagueId: league, name: "Kadıköy Kupası " + lastSat.slice(0, 4), format: "knockout", teamIds, legs: 1,
      pointsWin: 3, pointsDraw: 1, pointsLoss: 0, groupCount: 2, advancePerGroup: 2,
      startDate: addDays(lastSat, -10), kickoffTime: "21:00", teamSize: "7x7", shuffleTeams: true, status: "published", rand,
    });
    const groupCup = createTournament({
      leagueId: league, name: "Kış Grup Kupası", format: "groups", teamIds, legs: 1,
      pointsWin: 3, pointsDraw: 1, pointsLoss: 0, groupCount: 2, advancePerGroup: 2,
      startDate: addDays(lastSat, -6), kickoffTime: "20:00", teamSize: "7x7", shuffleTeams: true, status: "published", rand,
    });

    const roster = new Map<number, { id: number; position: string }[]>();
    for (const t of teamIds) roster.set(t, all<{ id: number; position: string }>("SELECT id, position FROM players WHERE team_id = ?", t));

    const goalsFor = () => {
      const r = rand();
      return r < 0.12 ? 0 : r < 0.32 ? 1 : r < 0.55 ? 2 : r < 0.75 ? 3 : r < 0.88 ? 4 : r < 0.95 ? 5 : 6;
    };
    const weighted = (team: number) => {
      const ps = roster.get(team)!;
      const pool = ps.flatMap((p) => Array(p.position === "FW" ? 6 : p.position === "MF" ? 3 : p.position === "DF" ? 1 : 0).fill(p.id));
      return pool[Math.floor(rand() * pool.length)] as number;
    };

    function play(m: Match, knockout: boolean) {
      if (!m.home_team_id || !m.away_team_id) return;
      const hs = goalsFor();
      const as = goalsFor();
      let hp: number | null = null;
      let ap: number | null = null;
      if (knockout && hs === as) {
        hp = 3 + Math.floor(rand() * 3);
        ap = hp + (rand() < 0.5 ? 1 : -1);
      }
      run("UPDATE matches SET home_score = ?, away_score = ?, home_pen = ?, away_pen = ?, status = 'finished' WHERE id = ?", hs, as, hp, ap, m.id);
      const add = (team: number, opp: number, count: number) => {
        for (let i = 0; i < count; i++) {
          const minute = 1 + Math.floor(rand() * 60);
          if (rand() < 0.05) {
            // own goal by an opponent counts for `team`
            run("INSERT INTO match_events (match_id, team_id, player_id, type, minute) VALUES (?, ?, ?, 'own_goal', ?)", m.id, opp, pick(roster.get(opp)!).id, minute);
            continue;
          }
          const scorer = weighted(team);
          let assist: number | null = null;
          if (rand() < 0.6) {
            const others = roster.get(team)!.filter((p) => p.id !== scorer && p.position !== "GK");
            assist = pick(others).id;
          }
          const type = rand() < 0.07 ? "penalty_goal" : "goal";
          run("INSERT INTO match_events (match_id, team_id, player_id, assist_id, type, minute) VALUES (?, ?, ?, ?, ?, ?)", m.id, team, scorer, type === "penalty_goal" ? null : assist, type, minute);
        }
      };
      add(m.home_team_id, m.away_team_id, hs);
      add(m.away_team_id, m.home_team_id, as);
      for (const team of [m.home_team_id, m.away_team_id]) {
        const yellows = Math.floor(rand() * 3);
        for (let i = 0; i < yellows; i++)
          run("INSERT INTO match_events (match_id, team_id, player_id, type, minute) VALUES (?, ?, ?, 'yellow', ?)", m.id, team, pick(roster.get(team)!).id, 5 + Math.floor(rand() * 55));
        if (rand() < 0.07)
          run("INSERT INTO match_events (match_id, team_id, player_id, type, minute) VALUES (?, ?, ?, 'red', ?)", m.id, team, pick(roster.get(team)!).id, 20 + Math.floor(rand() * 40));
      }
    }

    for (const t of [champ.id, groupCup.id]) {
      for (const m of all<Match>("SELECT * FROM matches WHERE tournament_id = ? ORDER BY kickoff", t)) {
        if ((m.kickoff ?? "") < nowIso) play(m, false);
      }
    }
    // Knockout: play round by round, advancing winners in between.
    const sizes = all<{ s: number }>("SELECT DISTINCT ko_size AS s FROM matches WHERE tournament_id = ? ORDER BY ko_size DESC", cup.id);
    for (const { s } of sizes) {
      syncKnockout(cup.id);
      for (const m of all<Match>("SELECT * FROM matches WHERE tournament_id = ? AND ko_size = ? AND status = 'scheduled'", cup.id, s)) {
        if ((m.kickoff ?? "") < nowIso) play(m, true);
      }
    }
    syncKnockout(cup.id);
    _conn.exec("COMMIT");
  } catch (e) {
    _conn.exec("ROLLBACK");
    throw e;
  }
}
