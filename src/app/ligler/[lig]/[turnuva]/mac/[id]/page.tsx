import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CalendarDays, MapPin } from "lucide-react";
import { Breadcrumbs, Container, TeamBadge } from "@/components/ui";
import { EventIcon, Score } from "@/components/football";
import { ShareButton } from "@/components/share-button";
import { currentUser } from "@/lib/auth";
import { eventsOfMatch, leagueBySlug, matchById, playersOfTeam } from "@/lib/queries";
import { EVENT_LABEL, POSITION_LABEL, fmtDateLong, fmtTime, koRoundName } from "@/lib/format";
import type { TeamLite } from "@/lib/types";

type P = { params: Promise<{ lig: string; turnuva: string; id: string }> };

function load(lig: string, turnuva: string, id: string, viewer?: number | null) {
  const league = leagueBySlug(lig, viewer);
  if (!league) return null;
  const r = matchById(Number(id));
  if (!r || r.tournament.league_id !== league.id || r.tournament.slug !== turnuva) return null;
  if (r.tournament.status === "draft" && league.owner_id !== viewer) return null;
  return { league, ...r };
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { lig, turnuva, id } = await params;
  const d = load(lig, turnuva, id);
  if (!d) return { title: "Maç bulunamadı" };
  const m = d.match;
  const score = m.status === "finished" ? `${m.home_score}:${m.away_score}` : "";
  return { title: `${m.home?.name ?? "?"} ${score || "-"} ${m.away?.name ?? "?"}, ${d.tournament.name}` };
}

export default async function MatchPage({ params }: P) {
  const { lig, turnuva, id } = await params;
  const user = await currentUser();
  const d = load(lig, turnuva, id, user?.id);
  if (!d) notFound();
  const { league, tournament: t, match: m } = d;
  const events = eventsOfMatch(m.id);
  const isOwner = user?.id === league.owner_id;
  const roundLabel = m.stage === "ko" ? koRoundName(m.ko_size) : `${m.round}. hafta${m.group_label ? `, ${m.group_label} Grubu` : ""}`;
  const finished = m.status === "finished";

  // Own goals are recorded against the player's team but count for the opponent.
  const scorersFor = (teamId: number | null) =>
    events.filter(
      (e) =>
        ((e.type === "goal" || e.type === "penalty_goal") && e.team_id === teamId) ||
        (e.type === "own_goal" && e.team_id !== teamId),
    );

  const teamHref = (x: TeamLite) => `/ligler/${league.slug}/takim/${x.slug}`;

  return (
    <>
      <div className="border-b border-line bg-paper">
        <Container className="pt-8 pb-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Breadcrumbs
              items={[
                { href: `/ligler/${league.slug}`, label: league.name },
                { href: `/ligler/${league.slug}/${t.slug}`, label: t.name },
                { label: "Maç" },
              ]}
            />
            <div className="flex gap-2">
              {isOwner && (
                <Link href={`/panel/mac/${m.id}`} className="btn btn-primary btn-sm">
                  Maçı düzenle
                </Link>
              )}
              <ShareButton title={`${m.home?.name} - ${m.away?.name}`} />
            </div>
          </div>

          <p className="mt-8 text-center text-sm font-semibold text-muted">
            {roundLabel}
            <span className={`ml-3 inline-flex h-6 items-center rounded-full px-2.5 text-xs ${finished ? "bg-ink text-white" : "bg-turf-soft text-turf-deep"}`}>
              {finished ? "Maç bitti" : "Oynanacak"}
            </span>
          </p>

          <div className="mx-auto mt-6 grid max-w-4xl grid-cols-[1fr_auto_1fr] items-start gap-3 sm:gap-8">
            <TeamSide team={m.home} href={m.home ? teamHref(m.home) : undefined} scorers={finished ? scorersFor(m.home_team_id) : []} />
            <div className="pt-2">
              <Score m={m} size="lg" />
            </div>
            <TeamSide team={m.away} href={m.away ? teamHref(m.away) : undefined} scorers={finished ? scorersFor(m.away_team_id) : []} />
          </div>

          <div className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-muted">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="h-4 w-4" aria-hidden /> {fmtDateLong(m.kickoff)}
              {fmtTime(m.kickoff) && `, ${fmtTime(m.kickoff)}`}
            </span>
            {m.venue && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4" aria-hidden /> {m.venue}
              </span>
            )}
          </div>
        </Container>
      </div>

      <Container className="grid gap-10 py-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <section aria-labelledby="olaylar">
          <h2 id="olaylar" className="mb-4 text-xl font-bold">Maç akışı</h2>
          {events.length === 0 ? (
            <p className="surface px-5 py-8 text-center text-muted">
              {finished ? "Bu maç için olay girilmemiş." : "Maç oynandığında goller ve kartlar burada görünecek."}
            </p>
          ) : (
            <ol className="surface relative overflow-hidden py-3">
              <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-line" aria-hidden />
              {events.map((e) => {
                // Own goals sit on the side of the team that benefited.
                const benefitsHome = e.type === "own_goal" ? e.team_id !== m.home_team_id : e.team_id === m.home_team_id;
                const content = (
                  <span className="min-w-0">
                    <span className="block font-semibold">{e.player_name ?? "Bilinmeyen oyuncu"}</span>
                    <span className="block text-xs text-muted">
                      {EVENT_LABEL[e.type]}
                      {e.assist_name && `, asist ${e.assist_name}`}
                    </span>
                  </span>
                );
                return (
                  <li key={e.id} className="relative grid grid-cols-[1fr_3.25rem_1fr] items-center gap-2 px-3 py-2">
                    <div className={`flex items-center justify-end gap-2.5 text-right text-sm ${benefitsHome ? "" : "invisible"}`}>
                      {benefitsHome && (
                        <>
                          {content}
                          <EventIcon type={e.type} />
                        </>
                      )}
                    </div>
                    <span className="relative z-10 mx-auto grid h-8 min-w-11 place-items-center rounded-full border border-line bg-paper px-2 text-xs font-bold tnum">
                      {e.minute != null ? `${e.minute}′` : "—"}
                    </span>
                    <div className={`flex items-center gap-2.5 text-sm ${benefitsHome ? "invisible" : ""}`}>
                      {!benefitsHome && (
                        <>
                          <EventIcon type={e.type} />
                          {content}
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
          {m.notes && (
            <div className="mt-6">
              <h3 className="mb-2 font-bold">Maç notu</h3>
              <p className="whitespace-pre-line text-ink-2">{m.notes}</p>
            </div>
          )}
        </section>

        <section aria-labelledby="kadrolar">
          <h2 id="kadrolar" className="mb-4 text-xl font-bold">Kadrolar</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            {[m.home, m.away].map((team, i) =>
              team ? (
                <div key={i} className="surface overflow-hidden">
                  <div className="flex items-center gap-2 border-b border-line px-3 py-2.5 font-semibold">
                    <TeamBadge team={team} size={22} /> <span className="truncate">{team.name}</span>
                  </div>
                  <ul className="divide-y divide-line text-sm">
                    {playersOfTeam(team.id).map((p) => (
                      <li key={p.id} className="flex items-center gap-2 px-3 py-1.5">
                        <span className="w-6 text-right font-bold text-muted tnum">{p.number ?? ""}</span>
                        <span className="min-w-0 flex-1 truncate">{p.name}</span>
                        <span className="text-xs text-faint" title={POSITION_LABEL[p.position]}>{p.position === "GK" ? "K" : p.position === "DF" ? "D" : p.position === "MF" ? "O" : "F"}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null,
            )}
          </div>
        </section>
      </Container>
    </>
  );
}

function TeamSide({ team, href, scorers }: { team: TeamLite | null; href?: string; scorers: { id: number; player_name: string | null; minute: number | null; type: string }[] }) {
  const head = (
    <>
      <TeamBadge team={team} size={72} />
      <span className="mt-3 block text-balance text-base font-bold sm:text-xl">{team?.name ?? "Belirlenecek"}</span>
    </>
  );
  return (
    <div className="flex flex-col items-center text-center">
      {href ? (
        <Link href={href} className="flex flex-col items-center hover:text-turf">
          {head}
        </Link>
      ) : (
        head
      )}
      {scorers.length > 0 && (
        <ul className="mt-3 space-y-0.5 text-xs text-muted sm:text-sm">
          {scorers.map((s) => (
            <li key={s.id}>
              {s.player_name} {s.minute != null && `${s.minute}′`}
              {s.type === "own_goal" && " (k.k.)"}
              {s.type === "penalty_goal" && " (p)"}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
