import Link from "next/link";
import { ExternalLink, Trash2 } from "lucide-react";
import { ownedMatch } from "@/lib/panel";
import { eventsOfMatch, matchById, playersOfTeam, venuesOfLeague } from "@/lib/queries";
import { EVENT_LABEL, koRoundName } from "@/lib/format";
import { deleteEvent, updateMatch } from "@/app/actions/panel";
import { Breadcrumbs, Container, Empty, TeamBadge } from "@/components/ui";
import { EventIcon } from "@/components/football";
import { Submit } from "@/components/panel-ui";
import { EventForm } from "@/components/event-form";

export default async function EditMatch({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { league, tournament: t } = await ownedMatch(id);
  const { match: m } = matchById(Number(id))!;
  const events = eventsOfMatch(m.id);
  const venues = venuesOfLeague(league.id);
  const round = m.stage === "ko" ? koRoundName(m.ko_size) : `${m.round}. hafta`;
  const [date, time] = (m.kickoff ?? "").split("T");
  const ready = !!(m.home && m.away);
  const num = "field text-center text-2xl font-bold tnum h-14 w-20";

  return (
    <Container className="py-8">
      <Breadcrumbs
        items={[
          { href: "/panel", label: "Liglerim" },
          { href: `/panel/lig/${league.id}`, label: league.name },
          { href: `/panel/turnuva/${t.id}`, label: t.name },
          { label: round },
        ]}
      />
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="display text-4xl">
          {m.home?.name ?? "Belirlenecek"} - {m.away?.name ?? "Belirlenecek"}
        </h1>
        <Link href={`/ligler/${league.slug}/${t.slug}/mac/${m.id}`} className="btn btn-ghost btn-sm">
          <ExternalLink className="h-4 w-4" aria-hidden /> Maç sayfasını aç
        </Link>
      </div>

      {!ready ? (
        <div className="mt-8">
          <Empty title="Eşleşme henüz belli değil">Önceki tur maçları tamamlandığında takımlar buraya otomatik yerleşir.</Empty>
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,6fr)_minmax(0,6fr)]">
          <form action={updateMatch} className="surface h-fit space-y-6 p-6">
            <input type="hidden" name="id" value={m.id} />
            <h2 className="text-lg font-bold">Skor ve bilgiler</h2>
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
              <div className="flex flex-col items-center gap-2 text-center text-sm font-semibold">
                <TeamBadge team={m.home} size={44} />
                {m.home!.name}
              </div>
              <div className="flex items-center gap-2">
                <input aria-label="Ev sahibi skoru" className={num} name="home_score" type="number" min={0} max={99} defaultValue={m.home_score ?? ""} />
                <span className="text-2xl text-line-2">:</span>
                <input aria-label="Deplasman skoru" className={num} name="away_score" type="number" min={0} max={99} defaultValue={m.away_score ?? ""} />
              </div>
              <div className="flex flex-col items-center gap-2 text-center text-sm font-semibold">
                <TeamBadge team={m.away} size={44} />
                {m.away!.name}
              </div>
            </div>
            {m.stage === "ko" && (
              <div className="flex items-center justify-center gap-2 text-sm">
                <span className="text-muted">Penaltılar</span>
                <input aria-label="Ev sahibi penaltı" className="field h-10 w-16 text-center" name="home_pen" type="number" min={0} max={99} defaultValue={m.home_pen ?? ""} />
                :
                <input aria-label="Deplasman penaltı" className="field h-10 w-16 text-center" name="away_pen" type="number" min={0} max={99} defaultValue={m.away_pen ?? ""} />
              </div>
            )}
            <div>
              <label className="label" htmlFor="status">Durum</label>
              <select className="field" id="status" name="status" defaultValue={m.status}>
                <option value="scheduled">Oynanacak</option>
                <option value="finished">Bitti</option>
              </select>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="date">Tarih</label>
                <input className="field" id="date" name="date" type="date" defaultValue={date} />
              </div>
              <div>
                <label className="label" htmlFor="time">Saat</label>
                <input className="field" id="time" name="time" type="time" defaultValue={time} />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="venue_id">Saha</label>
              <select className="field" id="venue_id" name="venue_id" defaultValue={m.venue_id ?? ""}>
                <option value="">Belirtilmedi</option>
                {venues.map((v) => (
                  <option key={v.id} value={v.id}>{v.name}</option>
                ))}
              </select>
              {venues.length === 0 && (
                <p className="hint">
                  Saha listesi boş. <Link className="link" href={`/panel/lig/${league.id}?sekme=sahalar`}>Saha ekle</Link>
                </p>
              )}
            </div>
            <div>
              <label className="label" htmlFor="notes">Maç notu</label>
              <textarea className="field" id="notes" name="notes" rows={3} maxLength={2000} defaultValue={m.notes} placeholder="Örn. Maç yağmur nedeniyle 10 dakika gecikmeli başladı." />
            </div>
            <Submit>Maçı kaydet</Submit>
          </form>

          <div className="space-y-6" id="olaylar">
            <section className="surface p-6">
              <h2 className="mb-4 text-lg font-bold">Olay ekle</h2>
              <EventForm
                matchId={m.id}
                home={{ id: m.home!.id, name: m.home!.name, players: playersOfTeam(m.home!.id).map((p) => ({ id: p.id, name: p.name, number: p.number })) }}
                away={{ id: m.away!.id, name: m.away!.name, players: playersOfTeam(m.away!.id).map((p) => ({ id: p.id, name: p.name, number: p.number })) }}
              />
            </section>
            <section className="surface overflow-hidden">
              <h2 className="border-b border-line px-5 py-3 font-bold">Kayıtlı olaylar</h2>
              {events.length === 0 ? (
                <p className="px-5 py-6 text-sm text-muted">Henüz olay girilmedi.</p>
              ) : (
                <ul className="divide-y divide-line">
                  {events.map((e) => (
                    <li key={e.id} className="flex items-center gap-3 px-5 py-2.5 text-sm">
                      <span className="w-9 font-bold tnum text-muted">{e.minute != null ? `${e.minute}′` : "—"}</span>
                      <EventIcon type={e.type} />
                      <span className="min-w-0 flex-1">
                        <span className="font-medium">{e.player_name ?? "Oyuncu belirtilmedi"}</span>
                        <span className="text-muted">
                          {" "}
                          {EVENT_LABEL[e.type].toLocaleLowerCase("tr-TR")}, {e.team_id === m.home_team_id ? m.home!.short : m.away!.short}
                          {e.assist_name && `, asist ${e.assist_name}`}
                        </span>
                      </span>
                      <form action={deleteEvent}>
                        <input type="hidden" name="match_id" value={m.id} />
                        <input type="hidden" name="id" value={e.id} />
                        {["goal", "penalty_goal", "own_goal"].includes(e.type) && <input type="hidden" name="sync_score" value="on" />}
                        <Submit className="grid h-8 w-8 place-items-center rounded-md text-muted hover:bg-red-soft hover:text-red" pendingText="…">
                          <Trash2 className="h-4 w-4" aria-label="Olayı sil" />
                        </Submit>
                      </form>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}
    </Container>
  );
}
