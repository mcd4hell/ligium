import Link from "next/link";
import Image from "next/image";
import { ArrowDown, ArrowRight, ArrowUpRight, CalendarDays, GitFork, LayoutGrid, Table2 } from "lucide-react";
import { CompactMatch, StandingsTable } from "@/components/football";
import { LiveTableDemo } from "@/components/live-table-demo";
import { Container } from "@/components/ui";
import { leagueBySlug, leagueStanding, matchesOfTournament, recentResults, tournamentsOfLeague } from "@/lib/queries";
import { publicDemo } from "@/lib/public-demo";
import { teamMap } from "@/lib/view";
import "./matchday.css";

const tools = [
  { href: "/araclar/puan-tablosu", icon: Table2, title: "Puan tablosu", text: "Takımları ekle, skorları gir ve puan durumunu paylaş." },
  { href: "/araclar/eleme-agaci", icon: GitFork, title: "Eleme ağacı", text: "Eşleşmeleri kur, kazananları sonraki tura taşı." },
  { href: "/araclar/grup-asamasi", icon: LayoutGrid, title: "Grup aşaması", text: "Kura çek ve gruplardan çıkan takımları belirle." },
];

export default function Home() {
  const league = leagueBySlug("kadikoy-aksam-ligi");
  const tournament = league && tournamentsOfLeague(league.id).find((item) => item.format === "league");
  const matches = tournament ? matchesOfTournament(tournament) : [];
  const recent = league ? recentResults(league.id, 4) : [];
  const leagueHref = league ? `/ligler/${league.slug}` : "/ligler";

  return (
    <div className="matchday">
      <section className="matchday-opening">
        <div className="matchday-backdrop" aria-hidden="true">
          <Image src="/ligium-match.jpg" alt="" fill sizes="100vw" preload unoptimized />
        </div>
        <Container className="matchday-hero">
          <div className="matchday-intro">
            <h1 className="display matchday-title">Maç günü.</h1>
            <p className="matchday-lead">Amatör futbol ligini kur. Fikstürü, skorları ve puan durumunu tek bağlantıda paylaş.</p>
            <div className="matchday-actions">
              <Link href={publicDemo ? leagueHref : "/kayit"} className="matchday-button">
                {publicDemo ? "Örnek ligi aç" : "Ücretsiz lig kur"} <ArrowUpRight size={18} aria-hidden />
              </Link>
              <a href="#turnuva-araclari" className="matchday-jump">Turnuva araçları <ArrowDown size={17} aria-hidden /></a>
            </div>
          </div>
          <LiveTableDemo />
        </Container>
      </section>

      <section id="turnuva-araclari" className="matchday-tool-section" aria-labelledby="turnuva-baslik">
        <Container className="matchday-tool-layout">
          <div className="matchday-tool-intro">
            <h2 id="turnuva-baslik" className="display matchday-heading">Turnuva araçları</h2>
            <p>Tarayıcıda, üyelik gerektirmeden. Sonucunu bağlantıyla paylaş ya da PNG olarak indir.</p>
          </div>
          <div className="matchday-tool-list">
            {tools.map(({ href, icon: Icon, title, text }) => (
              <Link key={href} href={href}>
                <span className="matchday-tool-icon"><Icon size={23} aria-hidden /></span>
                <span><strong>{title}</strong><span>{text}</span></span>
                <ArrowUpRight size={19} aria-hidden />
              </Link>
            ))}
          </div>
        </Container>
      </section>

      {league && tournament && (
        <section className="matchday-league">
          <Container>
            <div className="matchday-league-heading">
              <div>
                <h2 className="display matchday-heading">{league.name}</h2>
                <p>{tournament.name} için örnek puan durumu ve maç sonuçları.</p>
              </div>
              <Link href={leagueHref} className="btn btn-ghost"><CalendarDays size={17} aria-hidden /> Ligi incele</Link>
            </div>
            <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
              <div className="surface overflow-hidden">
                <h3 className="border-b border-line px-4 py-3 font-bold">Puan durumu</h3>
                <StandingsTable rows={leagueStanding(tournament, matches)} teams={teamMap(matches)} leagueSlug={league.slug} advance={1} advanceLabel="Lider" compact />
              </div>
              <div className="surface overflow-hidden">
                <h3 className="border-b border-line px-4 py-3 font-bold">Son maçlar</h3>
                <div className="divide-y divide-line">
                  {recent.map((match) => (
                    <CompactMatch key={match.id} m={match} href={`${leagueHref}/${match.tournament_slug}/mac/${match.id}`} sub={match.tournament_name} />
                  ))}
                </div>
              </div>
            </div>
          </Container>
        </section>
      )}

      <section className="matchday-season">
        <Container className="matchday-season-inner">
          <div>
            <h2 className="display matchday-heading">Kendi sezonunu başlat.</h2>
            <p>Takımlarını ekle, formatı belirle ve fikstürü oluştur.</p>
          </div>
          <Link href={publicDemo ? leagueHref : "/kayit"} className="matchday-button">
            {publicDemo ? "Örnek ligi aç" : "Ücretsiz lig kur"} <ArrowRight size={18} aria-hidden />
          </Link>
        </Container>
      </section>
    </div>
  );
}
