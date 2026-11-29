import { leagueBySlug, matchesOfTournament, realMatches, tournamentBySlug } from "@/lib/queries";
import { koRoundName } from "@/lib/format";

export const dynamic = "force-dynamic";

function esc(s: string) {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

function icsDate(local: string, addMinutes = 0) {
  // Kickoffs are stored as local wall-clock time; emit floating times so calendars keep them as-is.
  const [d, t] = local.split("T");
  const [y, mo, da] = d.split("-").map(Number);
  const [h, mi] = (t ?? "00:00").split(":").map(Number);
  const dt = new Date(Date.UTC(y, mo - 1, da, h, mi + addMinutes));
  const p = (n: number) => String(n).padStart(2, "0");
  return `${dt.getUTCFullYear()}${p(dt.getUTCMonth() + 1)}${p(dt.getUTCDate())}T${p(dt.getUTCHours())}${p(dt.getUTCMinutes())}00`;
}

export async function GET(req: Request, { params }: { params: Promise<{ lig: string; turnuva: string }> }) {
  const { lig, turnuva } = await params;
  const league = leagueBySlug(lig);
  const t = league && tournamentBySlug(league.id, turnuva);
  if (!league || !t) return new Response("Bulunamadı", { status: 404 });
  const origin = new URL(req.url).origin;
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Ligium//TR", `X-WR-CALNAME:${esc(t.name)}`, "CALSCALE:GREGORIAN"];
  for (const m of realMatches(matchesOfTournament(t))) {
    if (!m.kickoff) continue;
    const title = `${m.home?.name ?? "?"} - ${m.away?.name ?? "?"}${m.status === "finished" ? ` (${m.home_score}:${m.away_score})` : ""}`;
    const round = m.stage === "ko" ? koRoundName(m.ko_size) : `${m.round}. hafta`;
    lines.push(
      "BEGIN:VEVENT",
      `UID:ligium-match-${m.id}@ligium`,
      `DTSTAMP:${icsDate(new Date().toISOString().slice(0, 16))}Z`,
      `DTSTART:${icsDate(m.kickoff)}`,
      `DTEND:${icsDate(m.kickoff, 75)}`,
      `SUMMARY:${esc(title)}`,
      `DESCRIPTION:${esc(`${t.name}, ${round}`)}`,
      ...(m.venue ? [`LOCATION:${esc(m.venue)}`] : []),
      `URL:${origin}/ligler/${league.slug}/${t.slug}/mac/${m.id}`,
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return new Response(lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${t.slug}.ics"`,
    },
  });
}
