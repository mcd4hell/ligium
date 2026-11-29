import Link from "next/link";
import { ExternalLink, Plus, Trash2 } from "lucide-react";
import { ownedLeague } from "@/lib/panel";
import { teamsOfLeague, tournamentsOfLeague, venuesOfLeague } from "@/lib/queries";
import { FORMAT_LABEL } from "@/lib/format";
import { addTeam, addVenue, deleteLeague, deleteVenue, updateLeague } from "@/app/actions/panel";
import { Breadcrumbs, Container, Empty, StatusPill, TeamBadge } from "@/components/ui";
import { ColorField, Submit } from "@/components/panel-ui";
import { get } from "@/lib/db";

type P = { params: Promise<{ id: string }>; searchParams: Promise<{ sekme?: string }> };

const TABS = [
  ["turnuvalar", "Turnuvalar"],
  ["takimlar", "Takımlar"],
  ["sahalar", "Sahalar"],
  ["ayarlar", "Lig ayarları"],
] as const;

export default async function ManageLeague({ params, searchParams }: P) {
  const { id } = await params;
  const { sekme = "turnuvalar" } = await searchParams;
  const league = await ownedLeague(id);
  const teams = teamsOfLeague(league.id);
  const tours = tournamentsOfLeague(league.id, true);
  const venues = venuesOfLeague(league.id);
  const playerCounts = new Map(
    teams.map((t) => [t.id, get<{ c: number }>("SELECT COUNT(*) AS c FROM players WHERE team_id = ?", t.id)!.c]),
  );
  const base = `/panel/lig/${league.id}`;

  return (
    <>
      <div className="border-b border-line bg-paper">
        <Container className="pt-6">
          <Breadcrumbs items={[{ href: "/panel", label: "Liglerim" }, { label: league.name }]} />
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <span className="display grid h-14 w-14 place-items-center rounded-2xl text-xl text-white" style={{ background: league.color }} aria-hidden>
                {league.short.slice(0, 3)}
              </span>
              <div>
                <h1 className="display text-4xl">{league.name}</h1>
                <p className="text-sm text-muted">{league.published ? "Yayında, herkes görebilir" : "Gizli, yalnızca sen görüyorsun"}</p>
              </div>
            </div>
            <Link href={`/ligler/${league.slug}`} className="btn btn-ghost btn-sm">
              <ExternalLink className="h-4 w-4" aria-hidden /> Lig sayfasını aç
            </Link>
          </div>
          <nav className="-mb-px mt-6 flex gap-1 overflow-x-auto" aria-label="Lig yönetimi">
            {TABS.map(([k, label]) => (
              <Link
                key={k}
                href={`${base}?sekme=${k}`}
                aria-current={sekme === k ? "page" : undefined}
                className={`whitespace-nowrap border-b-2 px-3 pb-3 text-sm font-semibold ${sekme === k ? "border-turf text-ink" : "border-transparent text-muted hover:text-ink"}`}
              >
                {label}
                {k === "takimlar" && <span className="ml-1.5 text-faint">{teams.length}</span>}
                {k === "turnuvalar" && <span className="ml-1.5 text-faint">{tours.length}</span>}
              </Link>
            ))}
          </nav>
        </Container>
      </div>

      <Container className="py-8">
        {sekme === "turnuvalar" && (
          <section>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-bold">Turnuvalar</h2>
              {teams.length >= 2 ? (
                <Link href={`${base}/turnuva/yeni`} className="btn btn-primary btn-sm">
                  <Plus className="h-4 w-4" aria-hidden /> Yeni turnuva
                </Link>
              ) : null}
            </div>
            {tours.length === 0 ? (
              <Empty
                title="Henüz turnuva yok"
                action={
                  teams.length >= 2 ? (
                    <Link href={`${base}/turnuva/yeni`} className="btn btn-primary">İlk turnuvayı oluştur</Link>
                  ) : (
                    <Link href={`${base}?sekme=takimlar`} className="btn btn-primary">Takım ekle</Link>
                  )
                }
              >
                {teams.length >= 2 ? "Formatı ve takımları seç, fikstür otomatik oluşsun." : "Turnuva oluşturmak için önce en az 2 takım eklemelisin."}
              </Empty>
            ) : (
              <ul className="surface divide-y divide-line overflow-hidden">
                {tours.map((t) => (
                  <li key={t.id}>
                    <Link href={`/panel/turnuva/${t.id}`} className="flex flex-wrap items-center gap-4 px-5 py-4 hover:bg-chalk/60">
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2 font-bold">
                          {t.name} <StatusPill status={t.status} />
                        </span>
                        <span className="text-sm text-muted">
                          {FORMAT_LABEL[t.format]}, {t.teams} takım, {t.played}/{t.total} maç oynandı
                        </span>
                      </span>
                      <span className="text-sm font-semibold text-turf">Yönet</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {sekme === "takimlar" && (
          <div className="grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
            <section>
              <h2 className="mb-4 text-xl font-bold">Takımlar</h2>
              {teams.length === 0 ? (
                <Empty title="Henüz takım yok">Sağdaki formdan ilk takımını ekle. Renkler forma rozetinde kullanılır.</Empty>
              ) : (
                <ul className="surface divide-y divide-line overflow-hidden">
                  {teams.map((t) => (
                    <li key={t.id}>
                      <Link href={`${base}/takim/${t.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-chalk/60">
                        <TeamBadge team={t} size={32} />
                        <span className="flex-1 font-semibold">{t.name}</span>
                        <span className="text-sm text-muted">{playerCounts.get(t.id)} oyuncu</span>
                        <span className="text-sm font-semibold text-turf">Kadro</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section className="surface h-fit p-5">
              <h2 className="text-lg font-bold">Takım ekle</h2>
              <form action={addTeam} className="mt-4 space-y-4">
                <input type="hidden" name="league_id" value={league.id} />
                <div className="grid grid-cols-[1fr_6rem] gap-3">
                  <div>
                    <label className="label" htmlFor="tname">Takım adı</label>
                    <input className="field" id="tname" name="name" required minLength={2} maxLength={60} />
                  </div>
                  <div>
                    <label className="label" htmlFor="tshort">Kısaltma</label>
                    <input className="field uppercase" id="tshort" name="short" maxLength={3} placeholder="Oto" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <ColorField name="color1" label="Ana renk" defaultValue="#17603F" />
                  <ColorField name="color2" label="İkinci renk" defaultValue="#FFFFFF" />
                </div>
                <Submit className="btn btn-primary w-full" pendingText="Ekleniyor">Takımı ekle</Submit>
              </form>
            </section>
          </div>
        )}

        {sekme === "sahalar" && (
          <div className="grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
            <section>
              <h2 className="mb-1 text-xl font-bold">Sahalar</h2>
              <p className="mb-4 text-sm text-muted">Fikstür oluşturulurken maçlar sahalara sırayla dağıtılır. Her maçın sahasını sonradan değiştirebilirsin.</p>
              {venues.length === 0 ? (
                <Empty title="Henüz saha eklenmedi" />
              ) : (
                <ul className="surface divide-y divide-line overflow-hidden">
                  {venues.map((v) => (
                    <li key={v.id} className="flex items-center justify-between gap-3 px-4 py-3">
                      <span className="font-medium">{v.name}</span>
                      <form action={deleteVenue}>
                        <input type="hidden" name="league_id" value={league.id} />
                        <input type="hidden" name="id" value={v.id} />
                        <Submit className="btn btn-danger btn-sm" confirm={`${v.name} silinsin mi?`} pendingText="Siliniyor">
                          <Trash2 className="h-4 w-4" aria-hidden /> Sil
                        </Submit>
                      </form>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section className="surface h-fit p-5">
              <h2 className="text-lg font-bold">Saha ekle</h2>
              <form action={addVenue} className="mt-4 space-y-4">
                <input type="hidden" name="league_id" value={league.id} />
                <div>
                  <label className="label" htmlFor="vname">Saha adı</label>
                  <input className="field" id="vname" name="name" required maxLength={80} placeholder="Örn. Bornova Halı Saha 2" />
                </div>
                <Submit className="btn btn-primary w-full" pendingText="Ekleniyor">Sahayı ekle</Submit>
              </form>
            </section>
          </div>
        )}

        {sekme === "ayarlar" && (
          <div className="grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
            <form action={updateLeague} className="surface space-y-5 p-6">
              <input type="hidden" name="id" value={league.id} />
              <h2 className="text-xl font-bold">Lig ayarları</h2>
              <label className="flex items-start gap-3 rounded-lg border border-line bg-chalk/60 p-4">
                <input type="checkbox" name="published" defaultChecked={!!league.published} className="mt-1 h-4 w-4 accent-[#17603F]" />
                <span>
                  <span className="block font-semibold">Ligi yayınla</span>
                  <span className="block text-sm text-muted">Açıkken lig, Ligler sayfasında listelenir ve bağlantıya sahip herkes görebilir.</span>
                </span>
              </label>
              <div className="grid gap-4 sm:grid-cols-[1fr_6rem]">
                <div>
                  <label className="label" htmlFor="name">Lig adı</label>
                  <input className="field" id="name" name="name" defaultValue={league.name} required minLength={3} maxLength={80} />
                </div>
                <div>
                  <label className="label" htmlFor="short">Kısaltma</label>
                  <input className="field uppercase" id="short" name="short" defaultValue={league.short} maxLength={4} />
                </div>
              </div>
              <div>
                <label className="label" htmlFor="slug">Bağlantı</label>
                <div className="flex items-center rounded-lg border border-line-2 bg-chalk pl-3 text-sm text-muted focus-within:border-turf">
                  /ligler/
                  <input className="h-11 flex-1 rounded-r-lg bg-white px-2 text-ink outline-none" id="slug" name="slug" defaultValue={league.slug} maxLength={60} />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="label" htmlFor="city">Şehir</label>
                  <input className="field" id="city" name="city" defaultValue={league.city} maxLength={60} />
                </div>
                <div>
                  <label className="label" htmlFor="founded">Kuruluş yılı</label>
                  <input className="field" id="founded" name="founded" type="number" min={1900} max={2100} defaultValue={league.founded ?? ""} />
                </div>
                <ColorField name="color" label="Lig rengi" defaultValue={league.color} />
              </div>
              <div>
                <label className="label" htmlFor="organizer">Organizatör</label>
                <input className="field" id="organizer" name="organizer" defaultValue={league.organizer} maxLength={80} />
              </div>
              <div>
                <label className="label" htmlFor="description">Lig hakkında</label>
                <textarea className="field" id="description" name="description" rows={5} defaultValue={league.description} maxLength={2000} />
                <p className="hint">Kurallar, iletişim bilgisi, kayıt koşulları gibi bilgileri yazabilirsin.</p>
              </div>
              <Submit>Değişiklikleri kaydet</Submit>
            </form>

            <form action={deleteLeague} className="h-fit space-y-4 rounded-[14px] border border-[#efc2bb] bg-paper p-6">
              <input type="hidden" name="id" value={league.id} />
              <h2 className="text-lg font-bold text-red">Ligi sil</h2>
              <p className="text-sm text-ink-2">Lig; tüm takımları, oyuncuları, turnuvaları ve maçlarıyla kalıcı olarak silinir. Bu işlem geri alınamaz.</p>
              <div>
                <label className="label" htmlFor="confirm">Onaylamak için lig adını yaz: <strong>{league.name}</strong></label>
                <input className="field" id="confirm" name="confirm" autoComplete="off" required />
              </div>
              <Submit className="btn btn-danger w-full" pendingText="Siliniyor">Ligi kalıcı olarak sil</Submit>
            </form>
          </div>
        )}
      </Container>
    </>
  );
}
