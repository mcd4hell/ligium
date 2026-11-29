import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CalendarPlus } from "lucide-react";
import { Breadcrumbs, Container, Empty, StatusPill, TeamBadge } from "@/components/ui";
import { Bracket, CompactMatch, MatchRow, RoundHeading, StandingsTable } from "@/components/football";
import { ShareButton } from "@/components/share-button";
import { currentUser } from "@/lib/auth";
import {
  leagueBySlug,
  leagueStanding,
  matchesOfTournament,
  realMatches,
  tournamentBySlug,
  tournamentLeaders,
  venuesOfLeague,
  type LeaderRow,
  type MatchView,
} from "@/lib/queries";
import { FORMAT_LABEL, fmtDate, fmtDateLong, koRoundName } from "@/lib/format";
import { groupStandings } from "@/lib/tournament";
import { bracketFromMatches, groupBy, teamMap } from "@/lib/view";

type P = { params: Promise<{ lig: string; turnuva: string }>; searchParams: Promise<{ tur?: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { lig, turnuva } = await params;
  const l = leagueBySlug(lig);
  const t = l && tournamentBySlug(l.id, turnuva);
  if (!l || !t) return { title: "Turnuva bulunamadı" };
  return { title: `${t.name}, ${l.name}`, description: `${t.name} puan durumu, fikstür, sonuçlar ve istatistikler.` };
}

function roundTitle(m: MatchView) {
  if (m.stage === "ko") return koRoundName(m.ko_size);
  return `${m.round}. hafta`;
}

export default async function TournamentPage({ params, searchParams }: P) {
  const { lig, turnuva } = await params;
  const { tur } = await searchParams;
  const user = await currentUser();
  const league = leagueBySlug(lig, user?.id);
  if (!league) notFound();
  const isOwner = user?.id === league.owner_id;
  const t = tournamentBySlug(league.id, turnuva, isOwner);
  if (!t) notFound();

  const all = matchesOfTournament(t);
  const matches = realMatches(all);
  const teams = teamMap(all);
  const venues = venuesOfLeague(league.id);
  const leaders = tournamentLeaders(t.id);
  const base = `/ligler/${league.slug}/${t.slug}`;
  const matchHref = (m: MatchView) => `${base}/mac/${m.id}`;
  const teamHref = (x: { slug: string }) => `/ligler/${league.slug}/takim/${x.slug}`;

  const rounds = [...new Set(matches.map((m) => m.round))].sort((a, b) => a - b);
  const selectedRound = tur && rounds.includes(Number(tur)) ? Number(tur) : null;
  const shown = selectedRound ? matches.filter((m) => m.round === selectedRound) : matches;
  const byRound = groupBy(shown, (m) => m.round);

  const upcoming = matches.filter((m) => m.status === "scheduled" && m.home && m.away);
  const nextRound = upcoming[0]?.round;
  const nextMatches = nextRound ? upcoming.filter((m) => m.round === nextRound) : [];
  const finished = matches.filter((m) => m.status === "finished");
  const lastRound = finished.at(-1)?.round;
  const lastMatches = lastRound ? finished.filter((m) => m.round === lastRound) : [];

  const hasKo = all.some((m) => m.stage === "ko");
  const sections = [
    t.format === "league" && { id: "puan-durumu", label: "Puan durumu" },
    t.format === "groups" && { id: "gruplar", label: "Gruplar" },
    hasKo && { id: "eleme-agaci", label: "Eleme ağacı" },
    { id: "fikstur", label: "Fikstür" },
    { id: "istatistikler", label: "İstatistikler" },
  ].filter(Boolean) as { id: string; label: string }[];

  return (
    <>
      <div className="border-b border-line bg-paper">
        <Container className="pt-8">
          <Breadcrumbs items={[{ href: "/ligler", label: "Ligler" }, { href: `/ligler/${league.slug}`, label: league.name }, { label: t.name }]} />
          <div className="mt-5 flex flex-wrap items-start justify-between gap-5">
            <div className="min-w-0">
              <h1 className="display text-[clamp(2.2rem,5vw,3.6rem)]">{t.name}</h1>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 text-muted">
                <StatusPill status={t.status} />
                <span>{FORMAT_LABEL[t.format]}</span>
                <span aria-hidden className="text-line-2">/</span>
                <span>{t.team_size}</span>
                <span aria-hidden className="text-line-2">/</span>
                <span>Başlangıç {fmtDate(t.start_date)}</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {isOwner && (
                <Link href={`/panel/turnuva/${t.id}`} className="btn btn-primary btn-sm">
                  Turnuvayı yönet
                </Link>
              )}
              <a href={`${base}/takvim.ics`} className="btn btn-ghost btn-sm">
                <CalendarPlus className="h-4 w-4" aria-hidden /> Takvime ekle
              </a>
              <ShareButton title={t.name} />
            </div>
          </div>
          <nav aria-label="Bölümler" className="-mb-px mt-6 flex gap-1 overflow-x-auto">
            {sections.map((s) => (
              <a key={s.id} href={`#${s.id}`} className="whitespace-nowrap border-b-2 border-transparent px-3 pb-3 pt-1 text-sm font-semibold text-muted hover:border-line-2 hover:text-ink">
                {s.label}
              </a>
            ))}
          </nav>
        </Container>
      </div>

      <Container className="grid gap-10 py-10 lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)]">
        <div className="min-w-0 space-y-12">
          {t.format === "league" && (
            <section id="puan-durumu" className="scroll-mt-24" aria-label="Puan durumu">
              <h2 className="mb-4 text-xl font-bold">Puan durumu</h2>
              <div className="surface overflow-hidden">
                <StandingsTable rows={leagueStanding(t, all)} teams={teams} leagueSlug={league.slug} advance={1} advanceLabel="Lider" caption={`${t.name} puan durumu`} />
              </div>
              <p className="mt-2 text-xs text-muted">Eşitlikte sırasıyla averaj ve atılan gol sayısına bakılır.</p>
            </section>
          )}

          {t.format === "groups" && (
            <section id="gruplar" className="scroll-mt-24" aria-label="Gruplar">
              <h2 className="mb-4 text-xl font-bold">Gruplar</h2>
              <div className="grid gap-6 xl:grid-cols-2">
                {groupStandings(t).map((g) => (
                  <div key={g.label} className="surface overflow-hidden">
                    <div className="flex items-center justify-between border-b border-line px-4 py-3">
                      <h3 className="font-bold">{g.label} Grubu</h3>
                      {g.complete && <span className="text-xs font-semibold text-win">Tamamlandı</span>}
                    </div>
                    <StandingsTable rows={g.rows} teams={teams} leagueSlug={league.slug} advance={t.advance_per_group} advanceLabel="Eleme turuna çıkar" compact />
                  </div>
                ))}
              </div>
              {!hasKo && <p className="mt-3 text-sm text-muted">Grup maçları tamamlanınca eleme ağacı oluşturulacak.</p>}
            </section>
          )}

          {hasKo && (
            <section id="eleme-agaci" className="scroll-mt-24" aria-label="Eleme ağacı">
              <h2 className="mb-4 text-xl font-bold">Eleme ağacı</h2>
              <div className="surface p-3 sm:p-5">
                <Bracket rounds={bracketFromMatches(all, matchHref)} />
              </div>
            </section>
          )}

          <section id="fikstur" className="scroll-mt-24" aria-label="Fikstür">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-bold">Fikstür ve sonuçlar</h2>
            </div>
            {rounds.length > 1 && (
              <div className="mb-4 flex gap-1.5 overflow-x-auto pb-1" role="list" aria-label="Tur seç">
                <Link
                  role="listitem"
                  scroll={false}
                  href={`${base}#fikstur`}
                  className={`btn btn-sm ${selectedRound == null ? "bg-ink text-white" : "btn-ghost"}`}
                >
                  Tümü
                </Link>
                {rounds.map((r) => {
                  const sample = matches.find((m) => m.round === r)!;
                  return (
                    <Link
                      role="listitem"
                      key={r}
                      scroll={false}
                      href={`${base}?tur=${r}#fikstur`}
                      className={`btn btn-sm ${selectedRound === r ? "bg-ink text-white" : "btn-ghost"}`}
                    >
                      {sample.stage === "ko" ? koRoundName(sample.ko_size) : `${r}. hafta`}
                    </Link>
                  );
                })}
              </div>
            )}
            {shown.length === 0 ? (
              <Empty title="Fikstür boş" />
            ) : (
              <div className="surface overflow-hidden">
                {[...byRound.entries()].map(([r, ms]) => {
                  const groups = groupBy(ms, (m) => m.group_label ?? "");
                  return (
                    <div key={r} className="border-b border-line last:border-b-0">
                      <RoundHeading sub={fmtDateLong(ms[0].kickoff)}>{roundTitle(ms[0])}</RoundHeading>
                      {[...groups.entries()].map(([g, gms]) => (
                        <div key={g} className="divide-y divide-line">
                          {g && <p className="px-3 pt-2 text-xs font-semibold text-muted">{g} Grubu</p>}
                          {gms.map((m) => (
                            <MatchRow key={m.id} m={m} href={matchHref(m)} teamHref={teamHref} />
                          ))}
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section id="istatistikler" className="scroll-mt-24" aria-label="İstatistikler">
            <h2 className="mb-4 text-xl font-bold">İstatistikler</h2>
            <div className="grid gap-6 md:grid-cols-2">
              <Leaders title="Gol krallığı" unit="gol" rows={leaders.scorers} teams={teams} />
              <Leaders title="Asist" unit="asist" rows={leaders.assists} teams={teams} />
              <Leaders title="Sarı kart" unit="sarı" rows={leaders.yellows} teams={teams} chip="bg-yellow" />
              <Leaders title="Kırmızı kart" unit="kırmızı" rows={leaders.reds} teams={teams} chip="bg-red" />
            </div>
          </section>
        </div>

        <aside className="space-y-8">
          {nextMatches.length > 0 && (
            <section className="surface overflow-hidden">
              <RoundHeading sub={fmtDateLong(nextMatches[0].kickoff)}>Sıradaki: {roundTitle(nextMatches[0])}</RoundHeading>
              <div className="divide-y divide-line">
                {nextMatches.map((m) => (
                  <CompactMatch key={m.id} m={m} href={matchHref(m)} />
                ))}
              </div>
            </section>
          )}
          {lastMatches.length > 0 && (
            <section className="surface overflow-hidden">
              <RoundHeading sub={fmtDateLong(lastMatches[0].kickoff)}>Son sonuçlar: {roundTitle(lastMatches[0])}</RoundHeading>
              <div className="divide-y divide-line">
                {lastMatches.map((m) => (
                  <CompactMatch key={m.id} m={m} href={matchHref(m)} />
                ))}
              </div>
            </section>
          )}
          <section>
            <h2 className="mb-3 text-lg font-bold">Turnuva bilgisi</h2>
            <dl className="surface divide-y divide-line text-sm">
              {[
                ["Format", FORMAT_LABEL[t.format]],
                ["Kadro", t.team_size],
                t.format !== "knockout" && ["Sistem", t.legs === 2 ? "Çift devreli (iç saha ve deplasman)" : "Tek devreli"],
                t.format === "groups" && ["Gruplar", `${t.group_count} grup, her gruptan ilk ${t.advance_per_group}`],
                t.format !== "knockout" && ["Puanlama", `Galibiyet ${t.points_win}, beraberlik ${t.points_draw}, mağlubiyet ${t.points_loss}`],
                t.format !== "knockout" && ["Eşitlikte", "Averaj, sonra atılan gol"],
                t.format !== "league" && ["Eleme maçında beraberlik", "Penaltı atışları"],
                ["Başlangıç", fmtDateLong(t.start_date)],
              ]
                .filter(Boolean)
                .map((row) => {
                  const [k, v] = row as [string, string];
                  return (
                    <div key={k} className="grid grid-cols-[8.5rem_1fr] gap-3 px-4 py-2.5">
                      <dt className="text-muted">{k}</dt>
                      <dd className="font-medium">{v}</dd>
                    </div>
                  );
                })}
            </dl>
          </section>
          {venues.length > 0 && (
            <section>
              <h2 className="mb-2 text-lg font-bold">Sahalar</h2>
              <ul className="space-y-1 text-ink-2">
                {venues.map((v) => (
                  <li key={v.id}>{v.name}</li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </Container>
    </>
  );
}

function Leaders({ title, unit, rows, teams, chip }: { title: string; unit: string; rows: LeaderRow[]; teams: ReturnType<typeof teamMap>; chip?: string }) {
  return (
    <div className="surface overflow-hidden">
      <div className="flex items-center gap-2 border-b border-line px-4 py-3">
        {chip && <span className={`inline-block h-4 w-3 rounded-[2px] ${chip}`} aria-hidden />}
        <h3 className="font-bold">{title}</h3>
      </div>
      {rows.length === 0 ? (
        <p className="px-4 py-6 text-sm text-muted">Henüz kayıt yok.</p>
      ) : (
        <ol className="divide-y divide-line">
          {rows.slice(0, 6).map((r, i) => {
            const team = r.team_id ? teams[r.team_id] : null;
            return (
              <li key={`${r.player_id}-${r.team_id}`} className="flex items-center gap-3 px-4 py-2 text-sm">
                <span className="w-5 text-center font-semibold text-muted tnum">{i + 1}</span>
                <TeamBadge team={team} size={20} />
                <span className="min-w-0 flex-1 truncate font-medium">{r.name}</span>
                <span className="tnum">
                  <span className={i === 0 ? "display text-xl" : "font-bold"}>{r.value}</span>
                  <span className="sr-only"> {unit}</span>
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
