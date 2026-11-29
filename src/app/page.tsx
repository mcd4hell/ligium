import Link from "next/link";
import { ArrowRight, GitFork, LayoutGrid, Table2 } from "lucide-react";
import { LiveTableDemo } from "@/components/live-table-demo";
import { FeatureTabs } from "@/components/feature-tabs";
import { CompactMatch, EventIcon, MatchRow, StandingsTable } from "@/components/football";
import { Container, TeamBadge } from "@/components/ui";
import { get } from "@/lib/db";
import {
  eventsOfMatch,
  leagueStanding,
  matchesOfTournament,
  playersOfTeam,
  recentResults,
  tournamentsOfLeague,
} from "@/lib/queries";
import { EVENT_LABEL, POSITION_LABEL, fmtDayMonth } from "@/lib/format";
import { teamMap } from "@/lib/view";
import type { League } from "@/lib/types";
import { publicDemo } from "@/lib/public-demo";

function loadDemo() {
  const league =
    get<League>("SELECT * FROM leagues WHERE published = 1 AND slug = 'kadikoy-aksam-ligi'") ??
    get<League>("SELECT * FROM leagues WHERE published = 1 ORDER BY id LIMIT 1");
  if (!league) return null;
  const tours = tournamentsOfLeague(league.id);
  const t = tours.find((x) => x.format === "league") ?? tours[0];
  if (!t) return { league, tour: null };
  const matches = matchesOfTournament(t);
  const rows = leagueStanding(t, matches);
  const recent = recentResults(league.id, 4);
  const sample = recent.find((m) => (m.home_score ?? 0) + (m.away_score ?? 0) >= 3) ?? recent[0];
  const events = sample ? eventsOfMatch(sample.id) : [];
  const squadTeam = sample?.home ?? null;
  const squad = squadTeam ? playersOfTeam(squadTeam.id).slice(0, 7) : [];
  return { league, tour: t, matches, rows, recent, sample, events, squadTeam, squad, teams: teamMap(matches) };
}

export default function Home() {
  const demo = loadDemo();
  const demoHref = demo ? `/ligler/${demo.league.slug}` : "/ligler";

  return (
    <>
      {/* HERO */}
      <section className="border-b border-line py-3 sm:py-6">
        <Container>
          <div className="home-pitch relative isolate grid items-center gap-8 overflow-hidden rounded-2xl px-5 py-9 sm:px-9 sm:py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,480px)] lg:gap-10 lg:px-12 lg:py-14">
            <div>
              <h1 className="display text-[clamp(2.85rem,6.65vw,5.8rem)] text-white">
                <span className="block text-yellow">Skoru gir.</span>
                <span className="block">Tablo kendini yazsın.</span>
              </h1>
              <p className="mt-5 max-w-[39ch] text-base text-[#d4e8db] sm:text-lg">
                Amatör ligin ya da halı saha turnuvan için fikstür, puan tablosu, eleme ağacı ve maç raporları tek yerde. Takımlar,
                oyuncular ve izleyiciler hepsini tek bağlantıdan takip eder.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2">
                <Link href={publicDemo ? demoHref : "/kayit"} className="btn btn-light h-12 px-5 text-base">
                  {publicDemo ? "Demo ligi incele" : "Ücretsiz lig kur"}
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
                {demo && !publicDemo && (
                  <Link href={demoHref} className="inline-flex min-h-11 items-center text-sm font-semibold text-white underline decoration-white/45 underline-offset-4 hover:decoration-white">
                    Demo lige bak
                  </Link>
                )}
              </div>
            </div>
            <div className="min-w-0">
              <LiveTableDemo />
            </div>
          </div>
        </Container>
      </section>

      {/* LIVE EXAMPLE */}
      {demo?.tour && demo.rows && (
        <section className="py-12 sm:py-16">
          <Container>
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="display text-[clamp(2rem,4vw,3.3rem)]">{demo.league.name}</h2>
                <p className="mt-2 max-w-2xl text-ink-2">
                  Puan durumunu ve son maç sonuçlarını incele.
                </p>
              </div>
              <Link href={`/ligler/${demo.league.slug}/${demo.tour.slug}`} className="btn btn-ghost">
                {demo.tour.name} sayfasını aç
              </Link>
            </div>
            <div className="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
              <div className="surface overflow-hidden">
                <div className="border-b border-line px-4 py-3 font-semibold">Puan durumu</div>
                <StandingsTable rows={demo.rows} teams={demo.teams!} leagueSlug={demo.league.slug} advance={1} advanceLabel="Lider" compact />
              </div>
              <div className="surface overflow-hidden">
                <div className="border-b border-line px-4 py-3 font-semibold">Son sonuçlar</div>
                <div className="divide-y divide-line">
                  {demo.recent!.map((m) => (
                    <CompactMatch key={m.id} m={m} href={`/ligler/${demo.league.slug}/${m.tournament_slug}/mac/${m.id}`} sub={m.tournament_name} />
                  ))}
                </div>
              </div>
            </div>
          </Container>
        </section>
      )}

      {/* FEATURES */}
      <section className="border-y border-line bg-paper py-20">
        <Container>
          <h2 className="mb-10 max-w-3xl text-[clamp(1.8rem,3.5vw,2.6rem)] font-bold tracking-tight">
            Sezon boyunca elle tablo tutmaya son
          </h2>
          <FeatureTabs
            tabs={[
              {
                title: "Fikstür ve formatlar",
                text: "Takımları seç, formatı belirle. Lig, eleme veya grup + eleme fikstürü tarihleri ve sahalarıyla birlikte tek tıkla oluşur.",
                panel: <FixturePreview demo={demo} />,
              },
              {
                title: "Sonuçlar ve puan tablosu",
                text: "Skoru girdiğin an puanlar, averaj, form ve eleme ağacı yeniden hesaplanır. Beraberlikte penaltı sonucu da kaydedilir.",
                panel: demo?.rows ? (
                  <div className="surface overflow-hidden">
                    <StandingsTable rows={demo.rows.slice(0, 6)} teams={demo.teams!} advance={2} />
                  </div>
                ) : null,
              },
              {
                title: "Maç raporları",
                text: "Gol, asist, kendi kalesine gol, sarı ve kırmızı kartlar dakikasıyla kaydedilir. Her maçın paylaşılabilir bir sayfası olur.",
                panel: <ReportPreview demo={demo} />,
              },
              {
                title: "Takımlar ve kadrolar",
                text: "Forma numarası, mevki ve fotoğrafla kadro listesi. Oyuncuları takımlar arasında transfer et; istatistikler oyuncuyla gelir.",
                panel: <SquadPreview demo={demo} />,
              },
            ]}
          />
        </Container>
      </section>

      {/* FORMATS */}
      <section className="py-20">
        <Container>
          <h2 className="text-[clamp(1.8rem,3.5vw,2.6rem)] font-bold tracking-tight">Üç turnuva formatı</h2>
          <p className="mt-2 max-w-2xl text-ink-2">Aynı ligde istediğin kadar turnuva açabilirsin: sezon boyu lig, hafta sonu kupası, yaz grup turnuvası.</p>
          <div className="mt-10 grid gap-x-10 gap-y-12 md:grid-cols-3">
            <Format title="Lig usulü" text="Herkes herkesle bir ya da iki kez oynar. Galibiyet, beraberlik ve mağlubiyet puanlarını sen belirlersin.">
              <RoundRobinArt />
            </Format>
            <Format title="Eleme usulü" text="Tek maç eleme. Beraberlikte penaltılar kazananı belirler, kazanan otomatik olarak bir sonraki tura yerleşir.">
              <BracketArt />
            </Format>
            <Format title="Gruplar + eleme" text="Kura ile gruplar oluşur, her grubun ilk sıraları çapraz eşleşmeyle eleme ağacına geçer.">
              <GroupsArt />
            </Format>
          </div>
        </Container>
      </section>

      {/* TOOLS */}
      <section className="border-y border-line bg-paper py-20">
        <Container className="grid gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
          <div>
            <h2 className="text-[clamp(1.8rem,3.5vw,2.6rem)] font-bold tracking-tight">Hesap açmadan kullan</h2>
            <p className="mt-3 text-ink-2">
              Tek seferlik bir turnuva mı? Bu araçlar tarayıcında çalışır. Sonucu bağlantıyla paylaş ya da PNG olarak indir.
            </p>
          </div>
          <ul className="divide-y divide-line border-y border-line">
            {[
              { href: "/araclar/puan-tablosu", icon: Table2, title: "Puan tablosu hesaplayıcı", text: "Takımları yaz, maç sonuçlarını gir; sıralama, averaj ve form anında hesaplanır." },
              { href: "/araclar/eleme-agaci", icon: GitFork, title: "Eleme ağacı oluşturucu", text: "4'ten 32 takıma kadar kupa ağacı. Bay geçenler otomatik yerleşir." },
              { href: "/araclar/grup-asamasi", icon: LayoutGrid, title: "Grup aşaması oluşturucu", text: "Kura çek, grup maçlarını gir, gruptan çıkanlar eleme eşleşmelerine aktarılsın." },
            ].map((t) => (
              <li key={t.href}>
                <Link href={t.href} className="group flex items-start gap-5 py-6">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-turf-soft text-turf transition-colors group-hover:bg-turf group-hover:text-white">
                    <t.icon className="h-6 w-6" aria-hidden />
                  </span>
                  <span className="flex-1">
                    <span className="block text-lg font-bold group-hover:text-turf">{t.title}</span>
                    <span className="mt-1 block text-ink-2">{t.text}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* HOW IT WORKS */}
      <section className="py-20">
        <Container>
          <h2 className="text-[clamp(1.8rem,3.5vw,2.6rem)] font-bold tracking-tight">Üç adımda yayında</h2>
          <ol className="mt-10 grid gap-10 md:grid-cols-3">
            {[
              ["Ligini oluştur", "Lig adını, şehrini ve sahalarını gir. Takımları ekle, kadrolara oyuncuları yaz."],
              ["Turnuvayı kur", "Formatı ve katılan takımları seç. Fikstür tarihleriyle birlikte otomatik oluşur."],
              ["Maçları yönet", "Skorları ve olayları gir, turnuvayı yayınla. Bağlantıyı takım gruplarında paylaş."],
            ].map(([title, text], i) => (
              <li key={title} className="relative pl-14">
                <span className="display absolute left-0 top-0 text-5xl text-turf/25 tnum">{i + 1}</span>
                <h3 className="text-lg font-bold">{title}</h3>
                <p className="mt-1.5 text-ink-2">{text}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* CTA */}
      <section className="pb-4">
        <Container>
          <div className="relative overflow-hidden rounded-[22px] bg-turf px-6 py-14 text-white sm:px-12">
            <svg className="pointer-events-none absolute -right-24 top-1/2 h-[420px] w-[420px] -translate-y-1/2 opacity-15" viewBox="0 0 200 200" aria-hidden>
              <circle cx="100" cy="100" r="60" fill="none" stroke="#fff" strokeWidth="2" />
              <circle cx="100" cy="100" r="4" fill="#fff" />
              <path d="M100 0v200" stroke="#fff" strokeWidth="2" />
            </svg>
            <h2 className="display relative max-w-2xl text-[clamp(2.4rem,5vw,4rem)]">Bu sezonun tablosunu Ligium tutsun</h2>
            <p className="relative mt-4 max-w-xl text-white/80">{publicDemo ? "Demo ligi incele ve turnuva araçlarını tarayıcında dene." : "Kurulum birkaç dakika sürer. Kredi kartı istemiyoruz."}</p>
            <div className="relative mt-8 flex flex-wrap gap-3">
              <Link href={publicDemo ? "/araclar/puan-tablosu" : "/kayit"} className="btn btn-light h-12 px-6 text-base">
                {publicDemo ? "Puan tablosu oluştur" : "Ücretsiz lig kur"}
              </Link>
              <Link href="/ligler" className="btn h-12 border border-white/30 px-6 text-base text-white hover:bg-white/10">
                Ligleri gez
              </Link>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}

type Demo = ReturnType<typeof loadDemo>;

function FixturePreview({ demo }: { demo: Demo }) {
  if (!demo?.matches) return null;
  const nextRound = demo.matches.find((m) => m.status === "scheduled")?.round ?? 1;
  const ms = demo.matches.filter((m) => m.round === nextRound);
  return (
    <div className="surface overflow-hidden">
      <div className="flex items-baseline justify-between border-b border-line px-4 py-3">
        <span className="font-semibold">{nextRound}. hafta</span>
        <span className="text-sm text-muted">{fmtDayMonth(ms[0]?.kickoff)}</span>
      </div>
      <div className="divide-y divide-line">
        {ms.map((m) => (
          <div key={m.id}>
            <MatchRow m={m} showDate={false} />
            {m.venue && <p className="-mt-1.5 pb-2 text-center text-xs text-faint">{m.venue}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}

function ReportPreview({ demo }: { demo: Demo }) {
  const m = demo?.sample;
  if (!m) return null;
  return (
    <div className="surface overflow-hidden">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 border-b border-line px-5 py-6">
        <div className="flex flex-col items-center gap-2 text-center text-sm font-semibold">
          <TeamBadge team={m.home} size={44} />
          {m.home?.name}
        </div>
        <div className="display text-5xl tnum">
          {m.home_score}<span className="mx-1.5 text-line-2">:</span>{m.away_score}
        </div>
        <div className="flex flex-col items-center gap-2 text-center text-sm font-semibold">
          <TeamBadge team={m.away} size={44} />
          {m.away?.name}
        </div>
      </div>
      <ul className="divide-y divide-line text-sm">
        {demo!.events!.slice(0, 6).map((e) => {
          const home = e.team_id === m.home_team_id;
          return (
            <li key={e.id} className={`flex items-center gap-3 px-5 py-2.5 ${home ? "" : "flex-row-reverse text-right"}`}>
              <span className="w-8 shrink-0 text-center font-bold tnum text-muted">{e.minute}&prime;</span>
              <EventIcon type={e.type} />
              <span className="min-w-0">
                <span className="font-medium">{e.player_name}</span>
                <span className="text-muted"> {EVENT_LABEL[e.type].toLocaleLowerCase("tr-TR")}</span>
                {e.assist_name && <span className="block text-xs text-muted">Asist: {e.assist_name}</span>}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function SquadPreview({ demo }: { demo: Demo }) {
  if (!demo?.squadTeam) return null;
  return (
    <div className="surface overflow-hidden">
      <div className="flex items-center gap-3 border-b border-line px-4 py-3">
        <TeamBadge team={demo.squadTeam} size={36} />
        <div>
          <p className="font-semibold">{demo.squadTeam.name}</p>
          <p className="text-xs text-muted">Kadro</p>
        </div>
      </div>
      <ul className="divide-y divide-line">
        {demo.squad!.map((p) => (
          <li key={p.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
            <span className="display w-8 text-center text-2xl text-turf tnum">{p.number}</span>
            <span className="grid h-8 w-8 place-items-center rounded-full bg-chalk text-xs font-semibold text-muted">
              {p.name.split(" ").map((x) => x[0]).join("")}
            </span>
            <span className="flex-1 font-medium">{p.name}</span>
            <span className="text-muted">{POSITION_LABEL[p.position]}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Format({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-5 grid aspect-[16/10] place-items-center rounded-[14px] border border-line bg-paper p-6">{children}</div>
      <h3 className="text-lg font-bold">{title}</h3>
      <p className="mt-1.5 text-ink-2">{text}</p>
    </div>
  );
}

function RoundRobinArt() {
  const n = 5;
  return (
    <svg viewBox="0 0 160 110" className="h-full w-full" aria-hidden>
      {Array.from({ length: n }).map((_, r) =>
        Array.from({ length: n }).map((_, c) => (
          <rect
            key={`${r}-${c}`}
            x={30 + c * 22}
            y={5 + r * 20}
            width="18"
            height="16"
            rx="3"
            fill={r === c ? "#DDE3DA" : (r + c) % 3 === 0 ? "#17603F" : (r + c) % 3 === 1 ? "#E3EFE7" : "#F2C230"}
            opacity={r === c ? 0.6 : 1}
          />
        )),
      )}
    </svg>
  );
}

function BracketArt() {
  return (
    <svg viewBox="0 0 160 110" className="h-full w-full" fill="none" stroke="#9AA59E" strokeWidth="1.5" aria-hidden>
      {[8, 34, 60, 86].map((y) => (
        <rect key={y} x="8" y={y} width="38" height="14" rx="3" fill="#E3EFE7" stroke="none" />
      ))}
      <path d="M46 15h8v26h-8M46 67h8v26h-8M54 28h8M54 80h8" />
      <rect x="62" y="21" width="38" height="14" rx="3" fill="#E3EFE7" stroke="none" />
      <rect x="62" y="73" width="38" height="14" rx="3" fill="#E3EFE7" stroke="none" />
      <path d="M100 28h8v52h-8M108 54h8" />
      <rect x="116" y="47" width="38" height="14" rx="3" fill="#17603F" stroke="none" />
    </svg>
  );
}

function GroupsArt() {
  return (
    <svg viewBox="0 0 160 110" className="h-full w-full" aria-hidden>
      {[0, 1].map((g) => (
        <g key={g} transform={`translate(8 ${8 + g * 52})`}>
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x="0" y={i * 11} width="64" height="8" rx="2" fill={i < 2 ? "#17603F" : "#DDE3DA"} />
          ))}
        </g>
      ))}
      <path d="M78 20h10v36h-10M78 72h10v-16M88 56h10" fill="none" stroke="#9AA59E" strokeWidth="1.5" />
      <rect x="98" y="44" width="54" height="24" rx="4" fill="#F2C230" />
    </svg>
  );
}
