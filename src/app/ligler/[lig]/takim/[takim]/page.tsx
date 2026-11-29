import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Breadcrumbs, Container, Empty, FormPills, StatusPill, TeamBadge } from "@/components/ui";
import { MatchRow } from "@/components/football";
import { ShareButton } from "@/components/share-button";
import { PlayerAvatar } from "@/components/player-avatar";
import { currentUser } from "@/lib/auth";
import { leagueBySlug, matchesOfTeam, playersOfTeam, teamBySlug, teamPlayerStats, tournamentsOfTeam } from "@/lib/queries";
import { FORMAT_LABEL, POSITION_PLURAL } from "@/lib/format";

type P = { params: Promise<{ lig: string; takim: string }>; searchParams: Promise<{ sekme?: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { lig, takim } = await params;
  const l = leagueBySlug(lig);
  const t = l && teamBySlug(l.id, takim);
  if (!l || !t) return { title: "Takım bulunamadı" };
  return { title: `${t.name}, ${l.name}`, description: `${t.name} kadrosu, maçları ve istatistikleri.` };
}

export default async function TeamPage({ params, searchParams }: P) {
  const { lig, takim } = await params;
  const { sekme = "kadro" } = await searchParams;
  const user = await currentUser();
  const league = leagueBySlug(lig, user?.id);
  if (!league) notFound();
  const team = teamBySlug(league.id, takim);
  if (!team) notFound();

  const players = playersOfTeam(team.id);
  const pstats = new Map(teamPlayerStats(team.id).map((s) => [s.player_id, s]));
  const matches = matchesOfTeam(team);
  const tours = tournamentsOfTeam(team.id);
  const done = matches.filter((m) => m.status === "finished");

  let w = 0, d = 0, l = 0, gf = 0, ga = 0;
  const form: string[] = [];
  for (const m of done) {
    const home = m.home_team_id === team.id;
    const f = (home ? m.home_score : m.away_score) ?? 0;
    const a = (home ? m.away_score : m.home_score) ?? 0;
    gf += f;
    ga += a;
    const res: "G" | "B" | "M" = f > a ? "G" : f < a ? "M" : "B";
    if (res === "G") w++;
    else if (res === "M") l++;
    else d++;
    form.push(res);
  }
  const year = new Date().getFullYear();
  const base = `/ligler/${league.slug}/takim/${team.slug}`;

  return (
    <>
      <div className="relative overflow-hidden border-b border-line bg-paper">
        <div className="absolute inset-y-0 right-0 hidden w-1/3 opacity-[0.07] md:block" style={{ background: `linear-gradient(135deg, ${team.color1} 0 62%, ${team.color2} 62%)` }} aria-hidden />
        <Container className="relative py-8">
          <Breadcrumbs items={[{ href: "/ligler", label: "Ligler" }, { href: `/ligler/${league.slug}`, label: league.name }, { label: team.name }]} />
          <div className="mt-6 flex flex-wrap items-center gap-6">
            <TeamBadge team={team} size={88} />
            <div className="min-w-0 flex-1">
              <h1 className="display text-[clamp(2.2rem,5vw,3.6rem)]">{team.name}</h1>
              <p className="mt-1 text-muted">
                <Link href={`/ligler/${league.slug}`} className="hover:text-ink hover:underline">{league.name}</Link>, {tours.length} turnuva, {players.length} oyuncu
              </p>
            </div>
            <ShareButton title={team.name} />
          </div>

          <dl className="mt-8 grid grid-cols-3 gap-y-5 sm:grid-cols-6 lg:max-w-4xl">
            {[
              ["Maç", done.length],
              ["Galibiyet", w],
              ["Beraberlik", d],
              ["Mağlubiyet", l],
              ["Attığı gol", gf],
              ["Yediği gol", ga],
            ].map(([k, v]) => (
              <div key={k as string}>
                <dt className="text-sm text-muted">{k}</dt>
                <dd className="display text-4xl tnum">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-5 flex items-center gap-3 text-sm text-muted">
            Son 5 maç <FormPills form={form.slice(-5)} />
          </div>
          <p className="mt-2 text-xs text-faint">Tüm turnuvalardaki tamamlanmış maçlar. Penaltıyla biten eleme maçları beraberlik sayılır.</p>
        </Container>
        <Container>
          <nav className="-mb-px flex gap-1" aria-label="Takım sekmeleri">
            {[
              ["kadro", "Kadro"],
              ["maclar", "Maçlar"],
            ].map(([k, label]) => (
              <Link
                key={k}
                href={`${base}?sekme=${k}`}
                scroll={false}
                aria-current={sekme === k ? "page" : undefined}
                className={`border-b-2 px-3 pb-3 text-sm font-semibold ${sekme === k ? "border-turf text-ink" : "border-transparent text-muted hover:text-ink"}`}
              >
                {label}
              </Link>
            ))}
          </nav>
        </Container>
      </div>

      <Container className="grid gap-10 py-10 lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)]">
        <div className="min-w-0">
          {sekme === "maclar" ? (
            matches.length === 0 ? (
              <Empty title="Bu takımın henüz maçı yok" />
            ) : (
              <div className="surface divide-y divide-line overflow-hidden">
                {matches.map((m) => (
                  <div key={m.id}>
                    <MatchRow m={m} href={`/ligler/${league.slug}/${m.tournament_slug}/mac/${m.id}`} teamHref={(t) => `/ligler/${league.slug}/takim/${t.slug}`} />
                    <p className="-mt-1 pb-2 text-center text-xs text-faint">{m.tournament_name}</p>
                  </div>
                ))}
              </div>
            )
          ) : players.length === 0 ? (
            <Empty title="Kadro henüz girilmedi" />
          ) : (
            <div className="space-y-8">
              {(["GK", "DF", "MF", "FW"] as const).map((pos) => {
                const list = players.filter((p) => p.position === pos);
                if (!list.length) return null;
                return (
                  <section key={pos}>
                    <h2 className="mb-3 flex items-baseline gap-2 text-lg font-bold">
                      {POSITION_PLURAL[pos]} <span className="text-sm font-medium text-muted">{list.length}</span>
                    </h2>
                    <ul className="grid gap-px overflow-hidden rounded-[14px] border border-line bg-line sm:grid-cols-2">
                      {list.map((p) => {
                        const s = pstats.get(p.id);
                        return (
                          <li key={p.id} className="flex items-center gap-3 bg-paper px-4 py-3">
                            <span className="display w-9 text-center text-3xl tnum" style={{ color: team.color1 === "#FFFFFF" ? "#13221B" : team.color1 }}>
                              {p.number ?? ""}
                            </span>
                            <PlayerAvatar name={p.name} photo={p.photo} />
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-semibold">{p.name}</p>
                              <p className="text-xs text-muted">{p.birth_year ? `${year - p.birth_year} yaşında` : "Yaş girilmemiş"}</p>
                            </div>
                            {s && (s.goals > 0 || s.assists > 0 || s.yellows > 0 || s.reds > 0) && (
                              <span className="flex items-center gap-2.5 text-xs text-muted tnum">
                                {s.goals > 0 && <span title="Gol">⚽ {s.goals}</span>}
                                {s.assists > 0 && <span title="Asist">A {s.assists}</span>}
                                {s.yellows > 0 && (
                                  <span title="Sarı kart" className="inline-flex items-center gap-1">
                                    <span className="inline-block h-3 w-2 rounded-[1px] bg-yellow" /> {s.yellows}
                                  </span>
                                )}
                                {s.reds > 0 && (
                                  <span title="Kırmızı kart" className="inline-flex items-center gap-1">
                                    <span className="inline-block h-3 w-2 rounded-[1px] bg-red" /> {s.reds}
                                  </span>
                                )}
                              </span>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                );
              })}
            </div>
          )}
        </div>
        <aside>
          <h2 className="mb-3 text-lg font-bold">Turnuvalar</h2>
          {tours.length === 0 ? (
            <p className="text-sm text-muted">Henüz bir turnuvaya katılmadı.</p>
          ) : (
            <ul className="surface divide-y divide-line overflow-hidden">
              {tours.map((t) => (
                <li key={t.id}>
                  <Link href={`/ligler/${league.slug}/${t.slug}`} className="block px-4 py-3 hover:bg-chalk/60">
                    <span className="block font-semibold">{t.name}</span>
                    <span className="mt-1 flex items-center gap-2 text-sm text-muted">
                      {FORMAT_LABEL[t.format]}, {t.team_size} <StatusPill status={t.status} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </Container>
    </>
  );
}
