import Link from "next/link";
import { ownedLeague } from "@/lib/panel";
import { teamsOfLeague } from "@/lib/queries";
import { Breadcrumbs, Container, Empty } from "@/components/ui";
import { TournamentForm } from "@/components/tournament-form";

export default async function NewTournament({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const league = await ownedLeague(id);
  const teams = teamsOfLeague(league.id);
  const today = new Date().toISOString().slice(0, 10);
  return (
    <Container className="py-8">
      <Breadcrumbs items={[{ href: "/panel", label: "Liglerim" }, { href: `/panel/lig/${league.id}`, label: league.name }, { label: "Yeni turnuva" }]} />
      <h1 className="display mb-8 mt-4 text-4xl">Yeni turnuva</h1>
      {teams.length < 2 ? (
        <Empty title="Önce takım ekle" action={<Link href={`/panel/lig/${league.id}?sekme=takimlar`} className="btn btn-primary">Takım ekle</Link>}>
          Turnuva oluşturmak için ligde en az 2 takım olmalı.
        </Empty>
      ) : (
        <TournamentForm leagueId={league.id} teams={teams} defaultDate={today} />
      )}
    </Container>
  );
}
