import Link from "next/link";
import { ExternalLink, ListChecks } from "lucide-react";
import { ownedTournament } from "@/lib/panel";
import { matchesOfTournament, realMatches, type MatchView } from "@/lib/queries";
import { FORMAT_LABEL, fmtDateLong, fmtDayMonth, fmtTime, koRoundName } from "@/lib/format";
import { groupStandings, hasPlayoff } from "@/lib/tournament";
import { groupBy } from "@/lib/view";
import { deleteTournament, playoffAction, quickScore, setTournamentStatus, updateTournament } from "@/app/actions/panel";
import { Breadcrumbs, Container, StatusPill, TeamBadge } from "@/components/ui";
import { Submit } from "@/components/panel-ui";

type P = { params: Promise<{ id: string }>; searchParams: Promise<{ sekme?: string }> };

export default async function ManageTournament({ params, searchParams }: P) {
  const { id } = await params;
  const { sekme = "maclar" } = await searchParams;
  const { league, tournament: t } = await ownedTournament(id);
  const matches = realMatches(matchesOfTournament(t));
  const byRound = groupBy(matches, (m) => m.round);
  const played = matches.filter((m) => m.status === "finished").length;
  const groups = t.format === "groups" ? groupStandings(t) : [];
  const playoff = hasPlayoff(t.id);
  const groupsDone = groups.length > 0 && groups.every((g) => g.complete);
  const base = `/panel/turnuva/${t.id}`;

  return (
    <>
      <div className="border-b border-line bg-paper">
        <Container className="pt-6">
          <Breadcrumbs items={[{ href: "/panel", label: "Liglerim" }, { href: `/panel/lig/${league.id}`, label: league.name }, { label: t.name }]} />
          <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="display text-4xl">{t.name}</h1>
              <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">
                <StatusPill status={t.status} /> {FORMAT_LABEL[t.format]}, {played}/{matches.length} maç oynandı
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href={`/ligler/${league.slug}/${t.slug}`} className="btn btn-ghost btn-sm">
                <ExternalLink className="h-4 w-4" aria-hidden /> Sayfayı aç
              </Link>
              {t.status === "draft" && (
                <form action={setTournamentStatus}>
                  <input type="hidden" name="id" value={t.id} />
                  <input type="hidden" name="status" value="published" />
                  <Submit className="btn btn-primary btn-sm" pendingText="Yayınlanıyor">Yayınla</Submit>
                </form>
              )}
              {t.status === "published" && (
                <form action={setTournamentStatus}>
                  <input type="hidden" name="id" value={t.id} />
                  <input type="hidden" name="status" value="finished" />
                  <Submit className="btn btn-ghost btn-sm" pendingText="Kaydediliyor">Tamamlandı olarak işaretle</Submit>
                </form>
              )}
            </div>
          </div>
          {t.status === "draft" && !league.published && (
            <p className="mt-4 rounded-md bg-yellow-soft px-3 py-2 text-sm">
              Lig de gizli. Turnuvanın herkese görünmesi için <Link className="link" href={`/panel/lig/${league.id}?sekme=ayarlar`}>ligi de yayınla</Link>.
            </p>
          )}
          <nav className="-mb-px mt-6 flex gap-1" aria-label="Turnuva yönetimi">
            {[
              ["maclar", "Maçlar ve skorlar"],
              ["ayarlar", "Ayarlar"],
            ].map(([k, label]) => (
              <Link key={k} href={`${base}?sekme=${k}`} aria-current={sekme === k ? "page" : undefined} className={`border-b-2 px-3 pb-3 text-sm font-semibold ${sekme === k ? "border-turf text-ink" : "border-transparent text-muted hover:text-ink"}`}>
                {label}
              </Link>
            ))}
          </nav>
        </Container>
      </div>

      <Container className="py-8">
        {sekme === "ayarlar" ? (
          <div className="grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
            <form action={updateTournament} className="surface space-y-5 p-6">
              <input type="hidden" name="id" value={t.id} />
              <h2 className="text-xl font-bold">Turnuva ayarları</h2>
              <div>
                <label className="label" htmlFor="name">Turnuva adı</label>
                <input className="field" id="name" name="name" defaultValue={t.name} required maxLength={80} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="status">Durum</label>
                  <select className="field" id="status" name="status" defaultValue={t.status}>
                    <option value="draft">Taslak (gizli)</option>
                    <option value="published">Yayında</option>
                    <option value="finished">Tamamlandı</option>
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="team_size">Kadro</label>
                  <select className="field" id="team_size" name="team_size" defaultValue={t.team_size}>
                    {["5x5", "6x6", "7x7", "8x8", "9x9", "11x11"].map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>
              {t.format !== "knockout" && (
                <fieldset>
                  <legend className="label">Puanlama</legend>
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      ["points_win", "Galibiyet", t.points_win],
                      ["points_draw", "Beraberlik", t.points_draw],
                      ["points_loss", "Mağlubiyet", t.points_loss],
                    ].map(([k, l, v]) => (
                      <div key={k as string}>
                        <label className="mb-1 block text-xs text-muted" htmlFor={k as string}>{l}</label>
                        <input className="field" id={k as string} name={k as string} type="number" min={-5} max={10} defaultValue={v as number} />
                      </div>
                    ))}
                  </div>
                  <p className="hint">Değişiklik puan tablosuna hemen yansır.</p>
                </fieldset>
              )}
              <Submit>Ayarları kaydet</Submit>
            </form>
            <form action={deleteTournament} className="h-fit space-y-4 rounded-[14px] border border-[#efc2bb] bg-paper p-6">
              <input type="hidden" name="id" value={t.id} />
              <h2 className="text-lg font-bold text-red">Turnuvayı sil</h2>
              <p className="text-sm text-ink-2">Tüm maçlar, skorlar ve maç olayları silinir. Takımlar ve oyuncular ligde kalır.</p>
              <div>
                <label className="label" htmlFor="confirm">Onaylamak için turnuva adını yaz: <strong>{t.name}</strong></label>
                <input className="field" id="confirm" name="confirm" autoComplete="off" required />
              </div>
              <Submit className="btn btn-danger w-full" pendingText="Siliniyor">Turnuvayı sil</Submit>
            </form>
          </div>
        ) : (
          <div className="space-y-8">
            {t.format === "groups" && (
              <section className="surface flex flex-wrap items-center gap-4 p-5">
                <ListChecks className="h-6 w-6 text-turf" aria-hidden />
                <div className="min-w-0 flex-1">
                  <h2 className="font-bold">Eleme turu</h2>
                  <p className="text-sm text-muted">
                    {playoff
                      ? "Eleme ağacı oluşturuldu. Grup sonuçlarını değiştirirsen ağacı silip yeniden oluşturabilirsin."
                      : groupsDone
                        ? "Grup maçları tamamlandı. Gruplardan çıkan takımlarla eleme ağacını oluştur."
                        : "Grup maçları bittiğinde eleme ağacını buradan oluşturacaksın. İstersen şimdiki sıralamayla da oluşturabilirsin."}
                  </p>
                </div>
                <form action={playoffAction}>
                  <input type="hidden" name="id" value={t.id} />
                  {playoff ? (
                    <>
                      <input type="hidden" name="mode" value="delete" />
                      <Submit className="btn btn-danger btn-sm" confirm="Eleme maçları ve skorları silinsin mi?" pendingText="Siliniyor">Eleme ağacını sil</Submit>
                    </>
                  ) : (
                    <Submit className={`btn btn-sm ${groupsDone ? "btn-primary" : "btn-ghost"}`} pendingText="Oluşturuluyor">Eleme ağacını oluştur</Submit>
                  )}
                </form>
              </section>
            )}

            <p className="text-sm text-muted">
              İki skoru da girip kaydettiğinde maç tamamlanır. Golcüler, kartlar, tarih ve saha için maçın detayına gir.
            </p>

            {[...byRound.entries()].map(([r, ms]) => (
              <section key={r} className="surface overflow-hidden">
                <div className="flex items-baseline justify-between border-b border-line bg-chalk/60 px-4 py-2.5">
                  <h2 className="font-bold">{ms[0].stage === "ko" ? koRoundName(ms[0].ko_size) : `${r}. hafta`}</h2>
                  <span className="text-xs text-muted">{fmtDateLong(ms[0].kickoff)}</span>
                </div>
                <ul className="divide-y divide-line">
                  {ms.map((m) => (
                    <ScoreRow key={m.id} m={m} />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </Container>
    </>
  );
}

function ScoreRow({ m }: { m: MatchView }) {
  const ready = !!(m.home && m.away);
  const inp = "h-10 w-12 rounded-md border border-line-2 bg-white text-center text-lg font-bold tnum focus:border-turf focus:outline-none focus:ring-2 focus:ring-turf/20";
  return (
    <li id={`mac-${m.id}`} className={`scroll-mt-28 px-3 py-3 sm:px-4 ${m.status === "finished" ? "" : "bg-paper"}`}>
      <form action={quickScore} className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:grid-cols-[4rem_1fr_auto_1fr_auto] sm:gap-3">
        <input type="hidden" name="id" value={m.id} />
        <span className="hidden text-xs text-muted tnum sm:block">
          {fmtDayMonth(m.kickoff)}
          <br />
          {fmtTime(m.kickoff)}
          {m.group_label && <span className="block font-semibold">{m.group_label} Grubu</span>}
        </span>
        <span className="flex min-w-0 items-center justify-end gap-2 text-right text-sm font-medium">
          <span className="truncate">{m.home?.name ?? "Belirlenecek"}</span>
          <TeamBadge team={m.home} size={24} />
        </span>
        <span className="flex flex-col items-center gap-1">
          <span className="flex items-center gap-1.5">
            <input aria-label={`${m.home?.name ?? "Ev sahibi"} skoru`} name="home_score" type="number" min={0} max={99} defaultValue={m.home_score ?? ""} className={inp} disabled={!ready} />
            <span className="text-line-2">:</span>
            <input aria-label={`${m.away?.name ?? "Deplasman"} skoru`} name="away_score" type="number" min={0} max={99} defaultValue={m.away_score ?? ""} className={inp} disabled={!ready} />
          </span>
          {m.stage === "ko" && (
            <span className="flex items-center gap-1 text-xs text-muted">
              Pen.
              <input aria-label="Ev sahibi penaltı" name="home_pen" type="number" min={0} max={99} defaultValue={m.home_pen ?? ""} className="h-7 w-9 rounded border border-line-2 text-center text-sm tnum" disabled={!ready} />
              :
              <input aria-label="Deplasman penaltı" name="away_pen" type="number" min={0} max={99} defaultValue={m.away_pen ?? ""} className="h-7 w-9 rounded border border-line-2 text-center text-sm tnum" disabled={!ready} />
            </span>
          )}
        </span>
        <span className="flex min-w-0 items-center gap-2 text-sm font-medium">
          <TeamBadge team={m.away} size={24} />
          <span className="truncate">{m.away?.name ?? "Belirlenecek"}</span>
        </span>
        <span className="col-span-3 flex justify-center gap-2 sm:col-span-1">
          {ready && (
            <>
              <Submit className="btn btn-primary btn-sm" pendingText="Kaydediliyor">Kaydet</Submit>
              <Link href={`/panel/mac/${m.id}`} className="btn btn-ghost btn-sm">Detay</Link>
            </>
          )}
        </span>
      </form>
    </li>
  );
}
