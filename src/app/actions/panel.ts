"use server";

import fs from "node:fs";
import path from "node:path";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { dataDir, get, run, tx } from "@/lib/db";
import { shortCode, slugify } from "@/lib/format";
import { randomToken } from "@/lib/password";
import { publicDemo } from "@/lib/public-demo";
import { createTournament, deletePlayoff, generatePlayoff, syncKnockout } from "@/lib/tournament";
import type { League, Match, Player, Team, Tournament } from "@/lib/types";

/* ---------- helpers ---------- */

const str = (fd: FormData, k: string, max = 200) => String(fd.get(k) ?? "").trim().slice(0, max);
const int = (fd: FormData, k: string): number | null => {
  const v = String(fd.get(k) ?? "").trim();
  if (v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : null;
};
const color = (fd: FormData, k: string, fallback: string) => {
  const v = str(fd, k, 7);
  return /^#[0-9a-fA-F]{6}$/.test(v) ? v.toUpperCase() : fallback;
};
function back(url: string, msg?: { ok?: string; hata?: string }): never {
  const u = new URL(url, "http://x");
  if (msg?.ok) u.searchParams.set("ok", msg.ok);
  if (msg?.hata) u.searchParams.set("hata", msg.hata);
  redirect(u.pathname + u.search + u.hash);
}

async function ownLeague(leagueId: number) {
  const user = await requireUser();
  const l = get<League>("SELECT * FROM leagues WHERE id = ?", leagueId);
  if (!l || l.owner_id !== user.id) notFound();
  return l;
}
async function ownTeam(teamId: number) {
  const t = get<Team>("SELECT * FROM teams WHERE id = ?", teamId);
  if (!t) notFound();
  const l = await ownLeague(t.league_id);
  return { team: t, league: l };
}
async function ownTournament(tid: number) {
  const t = get<Tournament>("SELECT * FROM tournaments WHERE id = ?", tid);
  if (!t) notFound();
  const l = await ownLeague(t.league_id);
  return { tournament: t, league: l };
}
async function ownMatch(mid: number) {
  const m = get<Match>("SELECT * FROM matches WHERE id = ?", mid);
  if (!m) notFound();
  const r = await ownTournament(m.tournament_id);
  return { match: m, ...r };
}

function uniqueSlug(table: "leagues" | "teams", base: string, leagueId?: number, exceptId?: number) {
  let slug = slugify(base);
  const root = slug;
  let i = 2;
  const exists = (s: string) =>
    table === "leagues"
      ? get("SELECT id FROM leagues WHERE slug = ? AND id != ?", s, exceptId ?? -1)
      : get("SELECT id FROM teams WHERE league_id = ? AND slug = ? AND id != ?", leagueId!, s, exceptId ?? -1);
  while (exists(slug)) slug = `${root}-${i++}`;
  return slug;
}

/* ---------- leagues ---------- */

export async function createLeague(fd: FormData) {
  const user = await requireUser();
  const name = str(fd, "name", 80);
  if (name.length < 3) back("/panel", { hata: "Lig adı en az 3 karakter olmalı." });
  const count = get<{ c: number }>("SELECT COUNT(*) AS c FROM leagues WHERE owner_id = ?", user.id)!.c;
  if (count >= 50) back("/panel", { hata: "Bir hesapla en fazla 50 lig oluşturulabilir." });
  const id = run(
    "INSERT INTO leagues (owner_id, slug, name, short, city, founded, organizer) VALUES (?, ?, ?, ?, ?, ?, ?)",
    user.id,
    uniqueSlug("leagues", name),
    name,
    shortCode(name),
    str(fd, "city", 60),
    new Date().getFullYear(),
    user.name,
  ).id;
  back(`/panel/lig/${id}?sekme=takimlar`, { ok: "Lig oluşturuldu. Şimdi takımları ekle." });
}

export async function updateLeague(fd: FormData) {
  const l = await ownLeague(int(fd, "id")!);
  const name = str(fd, "name", 80);
  if (name.length < 3) back(`/panel/lig/${l.id}`, { hata: "Lig adı en az 3 karakter olmalı." });
  const slugInput = str(fd, "slug", 60);
  const slug = slugInput && slugify(slugInput) !== l.slug ? uniqueSlug("leagues", slugInput, undefined, l.id) : l.slug;
  run(
    `UPDATE leagues SET name = ?, slug = ?, short = ?, city = ?, founded = ?, description = ?, organizer = ?, color = ?, published = ? WHERE id = ?`,
    name,
    slug,
    (str(fd, "short", 4) || shortCode(name)).toLocaleUpperCase("tr-TR"),
    str(fd, "city", 60),
    int(fd, "founded"),
    str(fd, "description", 2000),
    str(fd, "organizer", 80),
    color(fd, "color", l.color),
    fd.get("published") === "on" ? 1 : 0,
    l.id,
  );
  back(`/panel/lig/${l.id}`, { ok: "Lig bilgileri kaydedildi." });
}

export async function deleteLeague(fd: FormData) {
  const l = await ownLeague(int(fd, "id")!);
  if (str(fd, "confirm") !== l.name) back(`/panel/lig/${l.id}`, { hata: "Silmek için lig adını aynen yazmalısın." });
  run("DELETE FROM leagues WHERE id = ?", l.id);
  back("/panel", { ok: "Lig silindi." });
}

export async function addVenue(fd: FormData) {
  const l = await ownLeague(int(fd, "league_id")!);
  const name = str(fd, "name", 80);
  if (name) run("INSERT INTO venues (league_id, name) VALUES (?, ?)", l.id, name);
  back(`/panel/lig/${l.id}?sekme=sahalar`, { ok: "Saha eklendi." });
}

export async function deleteVenue(fd: FormData) {
  const l = await ownLeague(int(fd, "league_id")!);
  run("DELETE FROM venues WHERE id = ? AND league_id = ?", int(fd, "id"), l.id);
  back(`/panel/lig/${l.id}?sekme=sahalar`, { ok: "Saha silindi." });
}

/* ---------- teams ---------- */

export async function addTeam(fd: FormData) {
  const l = await ownLeague(int(fd, "league_id")!);
  const name = str(fd, "name", 60);
  if (name.length < 2) back(`/panel/lig/${l.id}?sekme=takimlar`, { hata: "Takım adı en az 2 karakter olmalı." });
  const count = get<{ c: number }>("SELECT COUNT(*) AS c FROM teams WHERE league_id = ?", l.id)!.c;
  if (count >= 128) back(`/panel/lig/${l.id}?sekme=takimlar`, { hata: "Bir ligde en fazla 128 takım olabilir." });
  run(
    "INSERT INTO teams (league_id, slug, name, short, color1, color2) VALUES (?, ?, ?, ?, ?, ?)",
    l.id,
    uniqueSlug("teams", name, l.id),
    name,
    (str(fd, "short", 3) || shortCode(name)).toLocaleUpperCase("tr-TR"),
    color(fd, "color1", "#17603F"),
    color(fd, "color2", "#FFFFFF"),
  );
  back(`/panel/lig/${l.id}?sekme=takimlar`, { ok: `${name} eklendi.` });
}

export async function updateTeam(fd: FormData) {
  const { team, league } = await ownTeam(int(fd, "id")!);
  const name = str(fd, "name", 60) || team.name;
  run(
    "UPDATE teams SET name = ?, slug = ?, short = ?, color1 = ?, color2 = ? WHERE id = ?",
    name,
    name !== team.name ? uniqueSlug("teams", name, league.id, team.id) : team.slug,
    (str(fd, "short", 3) || shortCode(name)).toLocaleUpperCase("tr-TR"),
    color(fd, "color1", team.color1),
    color(fd, "color2", team.color2),
    team.id,
  );
  back(`/panel/lig/${league.id}/takim/${team.id}`, { ok: "Takım kaydedildi." });
}

export async function deleteTeam(fd: FormData) {
  const { team, league } = await ownTeam(int(fd, "id")!);
  const used = get("SELECT id FROM tournament_teams WHERE team_id = ? LIMIT 1", team.id);
  if (used) back(`/panel/lig/${league.id}/takim/${team.id}`, { hata: "Bu takım bir turnuvada yer alıyor. Önce turnuvayı sil." });
  run("DELETE FROM teams WHERE id = ?", team.id);
  back(`/panel/lig/${league.id}?sekme=takimlar`, { ok: "Takım silindi." });
}

/* ---------- players ---------- */

const POS = new Set(["GK", "DF", "MF", "FW"]);

async function savePhoto(file: FormDataEntryValue | null): Promise<string | null | "invalid"> {
  if (!file || typeof file === "string" || file.size === 0) return null;
  const ext = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[file.type];
  if (!ext || file.size > 2 * 1024 * 1024) return "invalid";
  const buf = Buffer.from(await file.arrayBuffer());
  // Magic-byte check so a renamed file can't pass as an image.
  const ok =
    (ext === "jpg" && buf[0] === 0xff && buf[1] === 0xd8) ||
    (ext === "png" && buf.subarray(0, 4).toString("hex") === "89504e47") ||
    (ext === "webp" && buf.subarray(8, 12).toString() === "WEBP");
  if (!ok) return "invalid";
  const dir = path.join(dataDir(), "uploads");
  fs.mkdirSync(dir, { recursive: true });
  const name = `${randomToken(12)}.${ext}`;
  fs.writeFileSync(path.join(dir, name), buf);
  return name;
}

function removePhoto(name: string | null) {
  if (!name || !/^[\w-]+\.(jpg|png|webp)$/.test(name)) return;
  try {
    fs.unlinkSync(path.join(dataDir(), "uploads", name));
  } catch {
    /* already gone */
  }
}

export async function savePlayer(fd: FormData) {
  const { team, league } = await ownTeam(int(fd, "team_id")!);
  const back_ = `/panel/lig/${league.id}/takim/${team.id}`;
  const id = int(fd, "id");
  const name = str(fd, "name", 60);
  if (name.length < 2) back(back_, { hata: "Oyuncu adı en az 2 karakter olmalı." });
  const pos = str(fd, "position", 2);
  const number = int(fd, "number");
  const birth = int(fd, "birth_year");
  const photo = await savePhoto(fd.get("photo"));
  if (photo === "invalid") back(back_, { hata: "Fotoğraf JPG, PNG veya WEBP olmalı ve 2 MB'ı geçmemeli." });
  const position = POS.has(pos) ? pos : "MF";
  const num = number != null && number >= 0 && number <= 99 ? number : null;
  const by = birth != null && birth > 1930 && birth <= new Date().getFullYear() ? birth : null;

  if (id) {
    const p = get<Player>("SELECT * FROM players WHERE id = ? AND team_id = ?", id, team.id);
    if (!p) notFound();
    if (photo) removePhoto(p.photo);
    if (fd.get("remove_photo") === "on") removePhoto(p.photo);
    run(
      "UPDATE players SET name = ?, number = ?, position = ?, birth_year = ?, photo = ? WHERE id = ?",
      name, num, position, by, photo ?? (fd.get("remove_photo") === "on" ? null : p.photo), id,
    );
    back(back_, { ok: `${name} güncellendi.` });
  }
  const count = get<{ c: number }>("SELECT COUNT(*) AS c FROM players WHERE team_id = ?", team.id)!.c;
  if (count >= 60) back(back_, { hata: "Bir takımda en fazla 60 oyuncu olabilir." });
  run(
    "INSERT INTO players (league_id, team_id, name, number, position, birth_year, photo) VALUES (?, ?, ?, ?, ?, ?, ?)",
    league.id, team.id, name, num, position, by, photo,
  );
  back(back_, { ok: `${name} kadroya eklendi.` });
}

export async function deletePlayer(fd: FormData) {
  const { team, league } = await ownTeam(int(fd, "team_id")!);
  const p = get<Player>("SELECT * FROM players WHERE id = ? AND team_id = ?", int(fd, "id"), team.id);
  if (p) {
    removePhoto(p.photo);
    run("DELETE FROM players WHERE id = ?", p.id);
  }
  back(`/panel/lig/${league.id}/takim/${team.id}`, { ok: "Oyuncu silindi." });
}

export async function transferPlayer(fd: FormData) {
  const { team, league } = await ownTeam(int(fd, "team_id")!);
  const target = get<Team>("SELECT * FROM teams WHERE id = ? AND league_id = ?", int(fd, "to_team_id"), league.id);
  const p = get<Player>("SELECT * FROM players WHERE id = ? AND team_id = ?", int(fd, "id"), team.id);
  if (!target || !p || target.id === team.id) back(`/panel/lig/${league.id}/takim/${team.id}`, { hata: "Transfer için başka bir takım seç." });
  tx(() => {
    run("UPDATE players SET team_id = ? WHERE id = ?", target!.id, p!.id);
    run("INSERT INTO transfers (player_id, from_team_id, to_team_id) VALUES (?, ?, ?)", p!.id, team.id, target!.id);
  });
  back(`/panel/lig/${league.id}/takim/${team.id}`, { ok: `${p!.name}, ${target!.name} takımına transfer edildi.` });
}

/* ---------- tournaments ---------- */

export type TournamentFormState = { error?: string } | undefined;

export async function createTournamentAction(_: TournamentFormState, fd: FormData): Promise<TournamentFormState> {
  const l = await ownLeague(int(fd, "league_id")!);
  const name = str(fd, "name", 80);
  const format = str(fd, "format") as Tournament["format"];
  const teamIds = fd.getAll("teams").map(Number).filter((n) => Number.isInteger(n));
  const valid = new Set(
    (get<{ ids: string }>("SELECT group_concat(id) AS ids FROM teams WHERE league_id = ?", l.id)?.ids ?? "").split(",").map(Number),
  );
  const teams = [...new Set(teamIds)].filter((t) => valid.has(t));
  const groupCount = Math.max(1, Math.min(8, int(fd, "group_count") ?? 2));
  const advance = Math.max(1, Math.min(4, int(fd, "advance_per_group") ?? 2));
  const startDate = str(fd, "start_date", 10);
  const time = str(fd, "kickoff_time", 5) || "20:00";

  if (name.length < 3) return { error: "Turnuva adı en az 3 karakter olmalı." };
  if (!["league", "knockout", "groups"].includes(format)) return { error: "Bir format seç." };
  if (teams.length < 2) return { error: "En az 2 takım seçmelisin." };
  if (teams.length > 64) return { error: "Bir turnuvada en fazla 64 takım olabilir." };
  if (format === "groups" && teams.length < groupCount * 2) return { error: `${groupCount} grup için en az ${groupCount * 2} takım gerekir.` };
  if (format === "groups" && advance * groupCount < 2) return { error: "Eleme turuna en az 2 takım çıkmalı." };
  if (format === "groups" && advance > Math.floor(teams.length / groupCount)) return { error: "Gruptan çıkacak takım sayısı grup büyüklüğünü aşamaz." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) return { error: "Başlangıç tarihini seç." };
  if (!/^\d{2}:\d{2}$/.test(time)) return { error: "Maç saatini SS:DD biçiminde gir." };

  const t = createTournament({
    leagueId: l.id,
    name,
    format,
    teamIds: teams,
    legs: int(fd, "legs") === 2 ? 2 : 1,
    pointsWin: int(fd, "points_win") ?? 3,
    pointsDraw: int(fd, "points_draw") ?? 1,
    pointsLoss: int(fd, "points_loss") ?? 0,
    groupCount,
    advancePerGroup: advance,
    startDate,
    kickoffTime: time,
    teamSize: str(fd, "team_size", 10) || "7x7",
    shuffleTeams: fd.get("shuffle") === "on",
    status: fd.get("publish") === "on" ? "published" : "draft",
  });
  back(`/panel/turnuva/${t.id}`, { ok: "Turnuva ve fikstür oluşturuldu." });
}

export async function updateTournament(fd: FormData) {
  const { tournament: t } = await ownTournament(int(fd, "id")!);
  const name = str(fd, "name", 80) || t.name;
  const status = str(fd, "status");
  run(
    "UPDATE tournaments SET name = ?, team_size = ?, points_win = ?, points_draw = ?, points_loss = ?, status = ? WHERE id = ?",
    name,
    str(fd, "team_size", 10) || t.team_size,
    int(fd, "points_win") ?? t.points_win,
    int(fd, "points_draw") ?? t.points_draw,
    int(fd, "points_loss") ?? t.points_loss,
    ["draft", "published", "finished"].includes(status) ? status : t.status,
    t.id,
  );
  back(`/panel/turnuva/${t.id}?sekme=ayarlar`, { ok: "Turnuva ayarları kaydedildi." });
}

export async function setTournamentStatus(fd: FormData) {
  const { tournament: t } = await ownTournament(int(fd, "id")!);
  const status = str(fd, "status");
  if (["draft", "published", "finished"].includes(status)) run("UPDATE tournaments SET status = ? WHERE id = ?", status, t.id);
  back(`/panel/turnuva/${t.id}`, { ok: status === "published" ? "Turnuva yayınlandı." : status === "finished" ? "Turnuva tamamlandı olarak işaretlendi." : "Turnuva taslağa alındı." });
}

export async function deleteTournament(fd: FormData) {
  const { tournament: t, league } = await ownTournament(int(fd, "id")!);
  if (str(fd, "confirm") !== t.name) back(`/panel/turnuva/${t.id}?sekme=ayarlar`, { hata: "Silmek için turnuva adını aynen yazmalısın." });
  run("DELETE FROM tournaments WHERE id = ?", t.id);
  back(`/panel/lig/${league.id}?sekme=turnuvalar`, { ok: "Turnuva silindi." });
}

export async function playoffAction(fd: FormData) {
  const { tournament: t } = await ownTournament(int(fd, "id")!);
  if (str(fd, "mode") === "delete") {
    deletePlayoff(t.id);
    back(`/panel/turnuva/${t.id}`, { ok: "Eleme turu silindi." });
  }
  generatePlayoff(t);
  back(`/panel/turnuva/${t.id}`, { ok: "Eleme ağacı grup sıralamasına göre oluşturuldu." });
}

/* ---------- matches ---------- */

function applyScore(m: Match, hs: number | null, as: number | null, hp: number | null, ap: number | null, explicitStatus?: string) {
  const clamp = (n: number | null) => (n == null ? null : Math.max(0, Math.min(99, n)));
  hs = clamp(hs); as = clamp(as); hp = clamp(hp); ap = clamp(ap);
  let status: Match["status"] = hs != null && as != null ? "finished" : "scheduled";
  if (explicitStatus === "scheduled") status = "scheduled";
  if (m.stage !== "ko" || hs !== as) { hp = null; ap = null; }
  if (status === "scheduled") { hs = hs ?? null; as = as ?? null; }
  run(
    "UPDATE matches SET home_score = ?, away_score = ?, home_pen = ?, away_pen = ?, status = ? WHERE id = ?",
    status === "finished" ? hs : null, status === "finished" ? as : null, status === "finished" ? hp : null, status === "finished" ? ap : null, status, m.id,
  );
  if (m.stage === "ko") syncKnockout(m.tournament_id);
}

export async function quickScore(fd: FormData) {
  const { match: m } = await ownMatch(int(fd, "id")!);
  const hs = int(fd, "home_score");
  const as = int(fd, "away_score");
  if (m.stage === "ko" && hs != null && hs === as && (int(fd, "home_pen") == null || int(fd, "home_pen") === int(fd, "away_pen"))) {
    back(`/panel/turnuva/${m.tournament_id}#mac-${m.id}`, { hata: "Eleme maçı berabere bitti: kazananı belirlemek için penaltı skorunu gir." });
  }
  applyScore(m, hs, as, int(fd, "home_pen"), int(fd, "away_pen"));
  back(`/panel/turnuva/${m.tournament_id}#mac-${m.id}`, { ok: "Skor kaydedildi." });
}

export async function updateMatch(fd: FormData) {
  const { match: m, league } = await ownMatch(int(fd, "id")!);
  const date = str(fd, "date", 10);
  const time = str(fd, "time", 5);
  const kickoff = /^\d{4}-\d{2}-\d{2}$/.test(date) ? `${date}T${/^\d{2}:\d{2}$/.test(time) ? time : "20:00"}` : m.kickoff;
  const venueId = int(fd, "venue_id");
  const venueOk = venueId ? get("SELECT id FROM venues WHERE id = ? AND league_id = ?", venueId, league.id) : null;
  run("UPDATE matches SET kickoff = ?, venue_id = ?, notes = ? WHERE id = ?", kickoff, venueOk ? venueId : null, str(fd, "notes", 2000), m.id);
  const hs = int(fd, "home_score");
  const as = int(fd, "away_score");
  const status = str(fd, "status");
  if (status === "finished" && (hs == null || as == null)) back(`/panel/mac/${m.id}`, { hata: "Maçı bitirmek için iki takımın skorunu da gir." });
  if (m.stage === "ko" && status === "finished" && hs === as && (int(fd, "home_pen") == null || int(fd, "home_pen") === int(fd, "away_pen")))
    back(`/panel/mac/${m.id}`, { hata: "Eleme maçı berabere: kazananı belirlemek için penaltı skorunu gir." });
  applyScore(m, hs, as, int(fd, "home_pen"), int(fd, "away_pen"), status);
  back(`/panel/mac/${m.id}`, { ok: "Maç kaydedildi." });
}

const EVENT_TYPES = new Set(["goal", "penalty_goal", "own_goal", "yellow", "red"]);

export async function addEvent(fd: FormData) {
  const { match: m } = await ownMatch(int(fd, "match_id")!);
  const type = str(fd, "type");
  const teamId = int(fd, "team_id");
  if (!EVENT_TYPES.has(type) || (teamId !== m.home_team_id && teamId !== m.away_team_id) || !teamId)
    back(`/panel/mac/${m.id}`, { hata: "Olay türü ve takım seç." });
  const pid = int(fd, "player_id");
  const aid = int(fd, "assist_id");
  const belongs = (id: number | null) => (id ? !!get("SELECT id FROM players WHERE id = ? AND team_id = ?", id, teamId) : true);
  if (!belongs(pid) || !belongs(aid)) back(`/panel/mac/${m.id}`, { hata: "Oyuncu seçilen takımda değil." });
  const minute = int(fd, "minute");
  run(
    "INSERT INTO match_events (match_id, team_id, player_id, assist_id, type, minute) VALUES (?, ?, ?, ?, ?, ?)",
    m.id, teamId, pid, type === "goal" && aid !== pid ? aid : null, type, minute != null ? Math.max(0, Math.min(150, minute)) : null,
  );

  // Keep the score in step with recorded goals when the organizer asks for it.
  if (fd.get("sync_score") === "on" && ["goal", "penalty_goal", "own_goal"].includes(type)) {
    syncScoreFromEvents(m);
  }
  back(`/panel/mac/${m.id}#olaylar`, { ok: "Olay eklendi." });
}

function syncScoreFromEvents(m: Match) {
  const rows = get<{ h: number; a: number }>(
    `SELECT
      SUM(CASE WHEN (type IN ('goal','penalty_goal') AND team_id = ?) OR (type = 'own_goal' AND team_id = ?) THEN 1 ELSE 0 END) AS h,
      SUM(CASE WHEN (type IN ('goal','penalty_goal') AND team_id = ?) OR (type = 'own_goal' AND team_id = ?) THEN 1 ELSE 0 END) AS a
     FROM match_events WHERE match_id = ?`,
    m.home_team_id, m.away_team_id, m.away_team_id, m.home_team_id, m.id,
  )!;
  const fresh = get<Match>("SELECT * FROM matches WHERE id = ?", m.id)!;
  applyScore(fresh, rows.h ?? 0, rows.a ?? 0, fresh.home_pen, fresh.away_pen, "finished");
}

export async function deleteEvent(fd: FormData) {
  const { match: m } = await ownMatch(int(fd, "match_id")!);
  run("DELETE FROM match_events WHERE id = ? AND match_id = ?", int(fd, "id"), m.id);
  if (fd.get("sync_score") === "on") syncScoreFromEvents(m);
  back(`/panel/mac/${m.id}#olaylar`, { ok: "Olay silindi." });
}

/* ---------- contact ---------- */

export async function sendMessage(fd: FormData) {
  if (publicDemo) redirect("/iletisim");
  const name = str(fd, "name", 80);
  const email = str(fd, "email", 120);
  const body = str(fd, "body", 4000);
  const topic = str(fd, "topic", 40) || "genel";
  if (str(fd, "website")) back("/iletisim", { ok: "Mesajın alındı." }); // honeypot
  if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || body.length < 10)
    back(`/iletisim?konu=${encodeURIComponent(topic)}`, { hata: "Adını, geçerli bir e-posta adresini ve en az 10 karakterlik mesajını yaz." });
  run("INSERT INTO messages (name, email, topic, body) VALUES (?, ?, ?, ?)", name, email, topic, body);
  back("/iletisim", { ok: "Mesajın alındı. En kısa sürede e-postayla dönüş yapacağız." });
}
