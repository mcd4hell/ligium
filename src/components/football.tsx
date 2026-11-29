import Link from "next/link";
import { fmtDayMonth, fmtTime } from "@/lib/format";
import type { MatchView } from "@/lib/queries";
import type { StandingRow } from "@/lib/standings";
import type { TeamLite } from "@/lib/types";
import { FormPills, TeamBadge } from "./ui";

/* ---------------- Standings ---------------- */

export function StandingsTable({
  rows,
  teams,
  leagueSlug,
  advance = 0,
  advanceLabel = "Üst tura çıkar",
  compact = false,
  caption,
}: {
  rows: StandingRow<number>[];
  teams: Record<number, TeamLite>;
  leagueSlug?: string;
  advance?: number;
  advanceLabel?: string;
  compact?: boolean;
  caption?: string;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[520px] border-collapse text-[0.92rem] tnum">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr className="border-b border-line text-left text-xs font-semibold text-muted">
            <th scope="col" className="w-10 py-2.5 pl-3 pr-1 text-center">#</th>
            <th scope="col" className="py-2.5 pr-2">Takım</th>
            <th scope="col" className="w-9 px-1 text-center" title="Oynanan">O</th>
            <th scope="col" className="w-9 px-1 text-center" title="Galibiyet">G</th>
            <th scope="col" className="w-9 px-1 text-center" title="Beraberlik">B</th>
            <th scope="col" className="w-9 px-1 text-center" title="Mağlubiyet">M</th>
            {!compact && <th scope="col" className="w-16 px-1 text-center" title="Atılan:yenilen">Gol</th>}
            <th scope="col" className="w-10 px-1 text-center" title="Averaj">Av</th>
            <th scope="col" className="w-11 px-1 text-center" title="Puan">P</th>
            {!compact && <th scope="col" className="hidden w-36 pl-2 pr-3 sm:table-cell">Form</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const t = teams[r.key];
            const adv = i < advance;
            return (
              <tr key={r.key} className="group border-b border-line last:border-b-0 hover:bg-chalk/70">
                <td className="relative py-2.5 pl-3 pr-1 text-center font-semibold text-muted">
                  {adv && <span className="absolute inset-y-1 left-0 w-[3px] rounded-r bg-turf" aria-hidden />}
                  {i + 1}
                </td>
                <td className="py-2 pr-2">
                  {t ? (
                    leagueSlug ? (
                      <Link href={`/ligler/${leagueSlug}/takim/${t.slug}`} className="inline-flex max-w-full items-center gap-2.5 font-medium hover:text-turf">
                        <TeamBadge team={t} size={26} />
                        <span className="truncate">{t.name}</span>
                      </Link>
                    ) : (
                      <span className="inline-flex items-center gap-2.5 font-medium">
                        <TeamBadge team={t} size={26} />
                        <span className="truncate">{t.name}</span>
                      </span>
                    )
                  ) : null}
                </td>
                <td className="px-1 text-center">{r.p}</td>
                <td className="px-1 text-center">{r.w}</td>
                <td className="px-1 text-center">{r.d}</td>
                <td className="px-1 text-center">{r.l}</td>
                {!compact && (
                  <td className="px-1 text-center text-ink-2">
                    {r.gf}:{r.ga}
                  </td>
                )}
                <td className={`px-1 text-center ${r.gd > 0 ? "text-win" : r.gd < 0 ? "text-red" : "text-muted"}`}>
                  {r.gd > 0 ? `+${r.gd}` : r.gd}
                </td>
                <td className="px-1 text-center text-base font-bold">{r.pts}</td>
                {!compact && (
                  <td className="hidden py-2 pl-2 pr-3 sm:table-cell">
                    <FormPills form={r.form} />
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
      {advance > 0 && (
        <p className="mt-2 flex items-center gap-2 px-3 text-xs text-muted">
          <span className="inline-block h-3 w-[3px] rounded bg-turf" aria-hidden /> {advanceLabel}
        </p>
      )}
    </div>
  );
}

/* ---------------- Matches ---------------- */

export function Score({ m, size = "md" }: { m: Pick<MatchView, "status" | "home_score" | "away_score" | "home_pen" | "away_pen" | "kickoff">; size?: "md" | "lg" }) {
  const finished = m.status === "finished" && m.home_score != null;
  if (size === "lg") {
    return (
      <div className="text-center">
        {finished ? (
          <div className="display tnum text-[clamp(3.5rem,10vw,6.5rem)] leading-none">
            {m.home_score}
            <span className="mx-2 text-line-2 sm:mx-4">:</span>
            {m.away_score}
          </div>
        ) : (
          <div className="display tnum text-[clamp(2.5rem,7vw,4.5rem)] leading-none text-muted">{fmtTime(m.kickoff) || "vs"}</div>
        )}
        {finished && m.home_pen != null && (
          <div className="mt-2 text-sm font-semibold text-muted">
            Penaltılar {m.home_pen}:{m.away_pen}
          </div>
        )}
      </div>
    );
  }
  return finished ? (
    <span className="inline-flex min-w-[4.25rem] items-center justify-center rounded-md bg-ink px-2 py-1 font-bold text-white tnum condensed text-[1.05rem]">
      {m.home_score}
      <span className="mx-1 opacity-50">:</span>
      {m.away_score}
      {m.home_pen != null && <span className="ml-1 text-[0.7rem] font-semibold opacity-70">({m.home_pen}:{m.away_pen})</span>}
    </span>
  ) : (
    <span className="inline-flex min-w-[4.25rem] items-center justify-center rounded-md border border-line-2 px-2 py-1 font-semibold text-ink-2 tnum condensed">
      {fmtTime(m.kickoff) || "—"}
    </span>
  );
}

export function MatchRow({
  m,
  href,
  teamHref,
  showDate = true,
  extra,
}: {
  m: MatchView;
  href?: string;
  teamHref?: (t: TeamLite) => string;
  showDate?: boolean;
  extra?: React.ReactNode;
}) {
  const homeWon = m.status === "finished" && (m.home_score ?? 0) + (m.home_pen ?? 0) / 100 > (m.away_score ?? 0) + (m.away_pen ?? 0) / 100;
  const awayWon = m.status === "finished" && (m.away_score ?? 0) + (m.away_pen ?? 0) / 100 > (m.home_score ?? 0) + (m.home_pen ?? 0) / 100;
  const side = (t: TeamLite | null, won: boolean, align: "left" | "right") => {
    const content = (
      <>
        <span className={`truncate ${won ? "font-semibold" : ""} ${t ? "" : "text-faint"}`}>{t?.name ?? "Belirlenecek"}</span>
        <TeamBadge team={t} size={26} />
      </>
    );
    const cls = `flex min-w-0 items-center gap-2.5 ${align === "right" ? "justify-end text-right" : "flex-row-reverse justify-end"}`;
    return t && teamHref ? (
      <Link href={teamHref(t)} className={`${cls} relative z-10 hover:text-turf`}>{content}</Link>
    ) : (
      <span className={cls}>{content}</span>
    );
  };
  return (
    <div className="group relative grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-3 py-2.5 hover:bg-chalk/70 sm:grid-cols-[4.5rem_1fr_auto_1fr_1.5rem] sm:gap-4">
      {showDate ? (
        <span className="hidden text-sm text-muted tnum sm:block">{fmtDayMonth(m.kickoff)}</span>
      ) : (
        <span className="hidden sm:block" />
      )}
      {side(m.home, homeWon, "right")}
      {href ? (
        <Link href={href} className="relative z-10 rounded-md" aria-label={`Maç detayı: ${m.home?.name ?? "?"} - ${m.away?.name ?? "?"}`}>
          <Score m={m} />
        </Link>
      ) : (
        <Score m={m} />
      )}
      {side(m.away, awayWon, "left")}
      <span className="hidden text-faint sm:block">{extra}</span>
    </div>
  );
}

/* ---------------- Bracket ---------------- */

export type BracketSide = { name: string; short?: string; color1?: string; color2?: string; score?: number | null; pen?: number | null; winner?: boolean; placeholder?: boolean };
export type BracketMatch = { key: string | number; href?: string; date?: string | null; home: BracketSide; away: BracketSide; bye?: boolean };
export type BracketRound = { title: string; matches: BracketMatch[] };

function BracketTeam({ s }: { s: BracketSide }) {
  return (
    <div className={`flex h-9 items-center gap-2 px-2.5 ${s.winner ? "font-semibold" : ""} ${s.placeholder ? "text-faint" : ""}`}>
      {s.color1 ? (
        <TeamBadge team={{ short: s.short ?? s.name.slice(0, 3), color1: s.color1, color2: s.color2 ?? "#fff" }} size={20} />
      ) : (
        <span className={`h-5 w-5 shrink-0 rounded ${s.placeholder ? "border border-dashed border-line-2" : "bg-line"}`} aria-hidden />
      )}
      <span className="min-w-0 flex-1 truncate text-sm">{s.name}</span>
      {s.score != null && (
        <span className="tnum condensed text-sm font-bold">
          {s.score}
          {s.pen != null && <sup className="ml-0.5 text-[0.65rem] text-muted">{s.pen}</sup>}
        </span>
      )}
    </div>
  );
}

export function Bracket({ rounds, id }: { rounds: BracketRound[]; id?: string }) {
  return (
    <div className="overflow-x-auto pb-2" id={id}>
      <div className="bracket inline-flex min-w-full gap-0">
        {rounds.map((r, ri) => (
          <div key={ri} className="flex min-w-[13.5rem] flex-1 flex-col">
            <div className="mb-3 px-4 text-sm font-semibold text-muted">{r.title}</div>
            <div className="flex flex-1 flex-col">
              {chunk(r.matches, ri === rounds.length - 1 ? 1 : 2).map((pair, pi) => (
                <div key={pi} className={`bracket-pair relative flex flex-1 flex-col ${ri === rounds.length - 1 ? "is-last" : ""} ${ri === 0 ? "is-first" : ""}`}>
                  {pair.map((m) => (
                    <div key={m.key} className="bracket-cell relative flex flex-1 items-center px-4 py-2">
                      <BracketCard m={m} />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function BracketCard({ m }: { m: BracketMatch }) {
  const body = (
    <div className={`w-full overflow-hidden rounded-[10px] border bg-paper ${m.bye ? "border-dashed border-line-2 opacity-70" : "border-line"} ${m.href ? "transition-colors hover:border-turf" : ""}`}>
      <BracketTeam s={m.home} />
      <div className="h-px bg-line" />
      <BracketTeam s={m.away} />
      {m.date && <div className="border-t border-line bg-chalk/60 px-2.5 py-1 text-[0.7rem] text-muted tnum">{m.date}</div>}
    </div>
  );
  return m.href ? (
    <Link href={m.href} className="block w-full">
      {body}
    </Link>
  ) : (
    body
  );
}

function chunk<T>(arr: T[], n: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n));
  return out;
}

export function RoundHeading({ children, sub }: { children: React.ReactNode; sub?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-line bg-chalk/60 px-3 py-2">
      <h3 className="text-sm font-bold">{children}</h3>
      {sub && <span className="text-xs text-muted">{sub}</span>}
    </div>
  );
}


export function EventIcon({ type }: { type: string }) {
  if (type === "yellow") return <span className="inline-block h-4 w-3 shrink-0 rounded-[2px] bg-yellow" aria-hidden />;
  if (type === "red") return <span className="inline-block h-4 w-3 shrink-0 rounded-[2px] bg-red" aria-hidden />;
  return (
    <svg viewBox="0 0 20 20" className={`h-4 w-4 shrink-0 ${type === "own_goal" ? "text-red" : "text-ink"}`} aria-hidden>
      <circle cx="10" cy="10" r="8.5" fill="#fff" stroke="currentColor" strokeWidth="1.5" />
      <path d="M10 5.5l3.3 2.4-1.3 3.9H8l-1.3-3.9z" fill="currentColor" />
    </svg>
  );
}


export function CompactMatch({ m, href, sub }: { m: MatchView; href: string; sub?: string }) {
  const done = m.status === "finished";
  return (
    <Link href={href} className="grid grid-cols-[1fr_auto] items-center gap-2 px-3 py-2 text-sm hover:bg-chalk/60">
      <span className="min-w-0 space-y-1">
        <span className="flex items-center gap-2">
          <TeamBadge team={m.home} size={20} />
          <span className="truncate">{m.home?.name}</span>
        </span>
        <span className="flex items-center gap-2">
          <TeamBadge team={m.away} size={20} />
          <span className="truncate">{m.away?.name}</span>
        </span>
        {sub && <span className="block pl-7 text-xs text-faint">{sub}</span>}
      </span>
      <span className="text-right tnum condensed font-bold">
        {done ? (
          <>
            <span className="block">{m.home_score}</span>
            <span className="block">{m.away_score}</span>
          </>
        ) : (
          <span className="font-semibold text-muted">{m.kickoff?.slice(11, 16)}</span>
        )}
      </span>
    </Link>
  );
}
