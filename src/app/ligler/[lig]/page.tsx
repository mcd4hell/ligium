import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { MapPin } from "lucide-react";
import { Breadcrumbs, Container, Empty, StatusPill, TeamBadge } from "@/components/ui";
import { MatchRow } from "@/components/football";
import { ShareButton } from "@/components/share-button";
import { currentUser } from "@/lib/auth";
import { leagueBySlug, recentResults, teamsOfLeague, tournamentsOfLeague, venuesOfLeague } from "@/lib/queries";
import { FORMAT_LABEL, fmtDate } from "@/lib/format";

type P = { params: Promise<{ lig: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { lig } = await params;
  const l = leagueBySlug(lig);
  if (!l) return { title: "Lig bulunamadı" };
  return { title: l.name, description: l.description.slice(0, 160) || `${l.name}: fikstür, puan tablosu ve maç sonuçları.` };
}

export default async function LeaguePage({ params }: P) {
  const { lig } = await params;
  const user = await currentUser();
  const league = leagueBySlug(lig, user?.id);
  if (!league) notFound();
  const isOwner = user?.id === league.owner_id;
  const tours = tournamentsOfLeague(league.id, isOwner);
  const teams = teamsOfLeague(league.id);
  const venues = venuesOfLeague(league.id);
  const recent = recentResults(league.id, 6);
  const played = tours.reduce((s, t) => s + t.played, 0);

  return (
    <>
      <div className="border-b border-line bg-paper">
        <Container className="py-8">
          <Breadcrumbs items={[{ href: "/ligler", label: "Ligler" }, { label: league.name }]} />
          <div className="mt-5 flex flex-wrap items-center gap-5">
            <span className="display grid h-16 w-16 place-items-center rounded-2xl text-2xl text-white" style={{ background: league.color }} aria-hidden>
              {league.short.slice(0, 3)}
            </span>
            <div className="min-w-0 flex-1">
              <h1 className="display text-[clamp(2.2rem,5vw,3.6rem)]">{league.name}</h1>
              <p className="mt-1 text-muted">
                {[league.city, league.founded ? `Kuruluş ${league.founded}` : null, `${tours.length} turnuva`, `${teams.length} takım`, `${played} maç oynandı`]
                  .filter(Boolean)
                  .join(", ")}
              </p>
            </div>
            <div className="flex gap-2">
              {isOwner && (
                <Link href={`/panel/lig/${league.id}`} className="btn btn-primary btn-sm">
                  Ligi yönet
                </Link>
              )}
              <ShareButton title={league.name} />
            </div>
          </div>
          {!league.published && (
            <p className="mt-4 rounded-md bg-yellow-soft px-3 py-2 text-sm">Bu lig yayında değil; sayfayı yalnızca sen görüyorsun.</p>
          )}
        </Container>
      </div>

      <Container className="grid gap-10 py-10 lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)]">
        <div className="space-y-10">
          <section aria-labelledby="turnuvalar">
            <h2 id="turnuvalar" className="mb-4 text-xl font-bold">Turnuvalar</h2>
            {tours.length === 0 ? (
              <Empty title="Henüz turnuva yok">Organizatör turnuva oluşturduğunda burada görünecek.</Empty>
            ) : (
              <ul className="surface divide-y divide-line overflow-hidden">
                {tours.map((t) => {
                  const pct = t.total ? Math.round((t.played / t.total) * 100) : 0;
                  return (
                    <li key={t.id}>
                      <Link href={`/ligler/${league.slug}/${t.slug}`} className="group grid gap-3 px-5 py-4 hover:bg-chalk/60 sm:grid-cols-[1fr_auto] sm:items-center">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-bold group-hover:text-turf">{t.name}</h3>
                            <StatusPill status={t.status} />
                          </div>
                          <p className="mt-0.5 text-sm text-muted">
                            {FORMAT_LABEL[t.format]}, {t.team_size}, {t.teams} takım
                            {t.last_match ? `, son maç ${fmtDate(t.last_match)}` : ""}
                          </p>
                        </div>
                        <div className="flex items-center gap-3 sm:w-48">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line" aria-hidden>
                            <div className="h-full rounded-full bg-turf" style={{ width: `${pct}%` }} />
                          </div>
                          <span className="text-sm tnum text-muted">
                            {t.played}/{t.total} maç
                          </span>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section aria-labelledby="sonuclar">
            <h2 id="sonuclar" className="mb-4 text-xl font-bold">Son sonuçlar</h2>
            {recent.length === 0 ? (
              <Empty title="Henüz oynanmış maç yok" />
            ) : (
              <div className="surface divide-y divide-line overflow-hidden">
                {recent.map((m) => (
                  <div key={m.id}>
                    <MatchRow
                      m={m}
                      href={`/ligler/${league.slug}/${m.tournament_slug}/mac/${m.id}`}
                      teamHref={(t) => `/ligler/${league.slug}/takim/${t.slug}`}
                    />
                    <p className="-mt-1 pb-2 text-center text-xs text-faint">{m.tournament_name}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-8">
          <section aria-labelledby="takimlar">
            <h2 id="takimlar" className="mb-3 text-lg font-bold">Takımlar</h2>
            {teams.length === 0 ? (
              <p className="text-sm text-muted">Henüz takım eklenmedi.</p>
            ) : (
              <ul className="surface divide-y divide-line overflow-hidden">
                {teams.map((t) => (
                  <li key={t.id}>
                    <Link href={`/ligler/${league.slug}/takim/${t.slug}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-chalk/60">
                      <TeamBadge team={t} size={28} />
                      <span className="font-medium">{t.name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
          {league.description && (
            <section>
              <h2 className="mb-2 text-lg font-bold">Lig hakkında</h2>
              <p className="whitespace-pre-line text-ink-2">{league.description}</p>
            </section>
          )}
          {league.organizer && (
            <section>
              <h2 className="mb-1 text-lg font-bold">Organizatör</h2>
              <p className="text-ink-2">{league.organizer}</p>
            </section>
          )}
          {venues.length > 0 && (
            <section>
              <h2 className="mb-2 text-lg font-bold">Sahalar</h2>
              <ul className="space-y-1.5">
                {venues.map((v) => (
                  <li key={v.id} className="flex items-center gap-2 text-ink-2">
                    <MapPin className="h-4 w-4 text-turf" aria-hidden /> {v.name}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </Container>
    </>
  );
}
