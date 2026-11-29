import Link from "next/link";
import { ArrowRightLeft, ExternalLink, Pencil, Trash2 } from "lucide-react";
import { ownedTeam } from "@/lib/panel";
import { playersOfTeam, teamsOfLeague } from "@/lib/queries";
import { POSITION_LABEL } from "@/lib/format";
import { deletePlayer, deleteTeam, savePlayer, transferPlayer, updateTeam } from "@/app/actions/panel";
import { Breadcrumbs, Container, Empty, TeamBadge } from "@/components/ui";
import { ColorField, Submit } from "@/components/panel-ui";
import { PlayerAvatar } from "@/components/player-avatar";
import type { Player } from "@/lib/types";

type P = { params: Promise<{ id: string; teamId: string }> };

function PlayerFields({ p, idp }: { p?: Player; idp: string }) {
  return (
    <div className="grid gap-3 sm:grid-cols-[1fr_5rem_9rem_7rem]">
      <div>
        <label className="label" htmlFor={`${idp}-name`}>Ad soyad</label>
        <input className="field" id={`${idp}-name`} name="name" defaultValue={p?.name} required minLength={2} maxLength={60} />
      </div>
      <div>
        <label className="label" htmlFor={`${idp}-num`}>Numara</label>
        <input className="field" id={`${idp}-num`} name="number" type="number" min={0} max={99} defaultValue={p?.number ?? ""} />
      </div>
      <div>
        <label className="label" htmlFor={`${idp}-pos`}>Mevki</label>
        <select className="field" id={`${idp}-pos`} name="position" defaultValue={p?.position ?? "MF"}>
          {Object.entries(POSITION_LABEL).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="label" htmlFor={`${idp}-by`}>Doğum yılı</label>
        <input className="field" id={`${idp}-by`} name="birth_year" type="number" min={1930} max={new Date().getFullYear()} defaultValue={p?.birth_year ?? ""} />
      </div>
      <div className="sm:col-span-4">
        <label className="label" htmlFor={`${idp}-photo`}>Fotoğraf</label>
        <input
          id={`${idp}-photo`}
          name="photo"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="block w-full text-sm text-muted file:mr-3 file:rounded-md file:border-0 file:bg-turf-soft file:px-3 file:py-2 file:font-semibold file:text-turf-deep hover:file:bg-[#d3e6da]"
        />
        <p className="hint">JPG, PNG veya WEBP, en fazla 2 MB. Kare fotoğraf en iyi sonucu verir.</p>
        {p?.photo && (
          <label className="mt-2 flex items-center gap-2 text-sm">
            <input type="checkbox" name="remove_photo" className="h-4 w-4 accent-[#d2402f]" /> Mevcut fotoğrafı kaldır
          </label>
        )}
      </div>
    </div>
  );
}

export default async function ManageTeam({ params }: P) {
  const { id, teamId } = await params;
  const { league, team } = await ownedTeam(id, teamId);
  const players = playersOfTeam(team.id);
  const others = teamsOfLeague(league.id).filter((t) => t.id !== team.id);
  const base = `/panel/lig/${league.id}`;

  return (
    <Container className="py-8">
      <Breadcrumbs items={[{ href: "/panel", label: "Liglerim" }, { href: `${base}?sekme=takimlar`, label: league.name }, { label: team.name }]} />
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <TeamBadge team={team} size={56} />
          <div>
            <h1 className="display text-4xl">{team.name}</h1>
            <p className="text-sm text-muted">{players.length} oyuncu</p>
          </div>
        </div>
        <Link href={`/ligler/${league.slug}/takim/${team.slug}`} className="btn btn-ghost btn-sm">
          <ExternalLink className="h-4 w-4" aria-hidden /> Takım sayfasını aç
        </Link>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)]">
        <div className="space-y-8">
          <section>
            <h2 className="mb-4 text-xl font-bold">Kadro</h2>
            {players.length === 0 ? (
              <Empty title="Kadro boş">Aşağıdaki formdan oyuncu ekle.</Empty>
            ) : (
              <ul className="surface divide-y divide-line">
                {players.map((p) => (
                  <li key={p.id}>
                    <details className="group">
                      <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 hover:bg-chalk/60 [&::-webkit-details-marker]:hidden">
                        <span className="display w-8 text-center text-2xl text-turf tnum">{p.number ?? "–"}</span>
                        <PlayerAvatar name={p.name} photo={p.photo} size={36} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold">{p.name}</span>
                          <span className="block text-xs text-muted">
                            {POSITION_LABEL[p.position]}
                            {p.birth_year ? `, ${p.birth_year}` : ""}
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-1 text-sm font-semibold text-turf">
                          <Pencil className="h-4 w-4" aria-hidden />
                          <span className="group-open:hidden">Düzenle</span>
                          <span className="hidden group-open:inline">Kapat</span>
                        </span>
                      </summary>
                      <div className="space-y-4 border-t border-line bg-chalk/50 px-4 py-4">
                        <form action={savePlayer} className="space-y-4">
                          <input type="hidden" name="team_id" value={team.id} />
                          <input type="hidden" name="id" value={p.id} />
                          <PlayerFields p={p} idp={`p${p.id}`} />
                          <Submit className="btn btn-primary btn-sm">Oyuncuyu kaydet</Submit>
                        </form>
                        <div className="flex flex-wrap items-end gap-3 border-t border-line pt-4">
                          {others.length > 0 && (
                            <form action={transferPlayer} className="flex flex-wrap items-end gap-2">
                              <input type="hidden" name="team_id" value={team.id} />
                              <input type="hidden" name="id" value={p.id} />
                              <div>
                                <label className="label" htmlFor={`tr-${p.id}`}>Transfer et</label>
                                <select className="field h-9 w-56 text-sm" id={`tr-${p.id}`} name="to_team_id" required defaultValue="">
                                  <option value="" disabled>Takım seç</option>
                                  {others.map((o) => (
                                    <option key={o.id} value={o.id}>{o.name}</option>
                                  ))}
                                </select>
                              </div>
                              <Submit className="btn btn-ghost btn-sm" pendingText="Transfer ediliyor">
                                <ArrowRightLeft className="h-4 w-4" aria-hidden /> Transfer et
                              </Submit>
                            </form>
                          )}
                          <form action={deletePlayer} className="ml-auto">
                            <input type="hidden" name="team_id" value={team.id} />
                            <input type="hidden" name="id" value={p.id} />
                            <Submit className="btn btn-danger btn-sm" confirm={`${p.name} silinsin mi? Maç olaylarındaki adı da kaybolur.`} pendingText="Siliniyor">
                              <Trash2 className="h-4 w-4" aria-hidden /> Sil
                            </Submit>
                          </form>
                        </div>
                      </div>
                    </details>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="surface p-5">
            <h2 className="mb-4 text-lg font-bold">Oyuncu ekle</h2>
            <form action={savePlayer} className="space-y-4">
              <input type="hidden" name="team_id" value={team.id} />
              <PlayerFields idp="new" />
              <Submit pendingText="Ekleniyor">Kadroya ekle</Submit>
            </form>
          </section>
        </div>

        <aside className="space-y-6">
          <form action={updateTeam} className="surface space-y-4 p-5">
            <input type="hidden" name="id" value={team.id} />
            <h2 className="text-lg font-bold">Takım bilgileri</h2>
            <div>
              <label className="label" htmlFor="name">Takım adı</label>
              <input className="field" id="name" name="name" defaultValue={team.name} required maxLength={60} />
            </div>
            <div>
              <label className="label" htmlFor="short">Kısaltma</label>
              <input className="field uppercase" id="short" name="short" defaultValue={team.short} maxLength={3} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <ColorField name="color1" label="Ana renk" defaultValue={team.color1} />
              <ColorField name="color2" label="İkinci renk" defaultValue={team.color2} />
            </div>
            <Submit className="btn btn-primary w-full">Takımı kaydet</Submit>
          </form>
          <form action={deleteTeam} className="rounded-[14px] border border-[#efc2bb] bg-paper p-5">
            <input type="hidden" name="id" value={team.id} />
            <h2 className="font-bold text-red">Takımı sil</h2>
            <p className="mb-3 mt-1 text-sm text-ink-2">Bir turnuvada yer alan takım silinemez.</p>
            <Submit className="btn btn-danger w-full" confirm={`${team.name} ve kadrosu silinsin mi?`} pendingText="Siliniyor">
              Takımı sil
            </Submit>
          </form>
        </aside>
      </div>
    </Container>
  );
}
