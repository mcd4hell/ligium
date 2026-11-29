import Link from "next/link";
import { Plus } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { leaguesOfOwner } from "@/lib/queries";
import { createLeague } from "@/app/actions/panel";
import { Container } from "@/components/ui";
import { Submit } from "@/components/panel-ui";

export default async function PanelHome({ searchParams }: { searchParams: Promise<{ hosgeldin?: string }> }) {
  const user = await requireUser();
  const { hosgeldin } = await searchParams;
  const leagues = leaguesOfOwner(user.id);

  return (
    <Container className="py-10">
      <h1 className="display text-5xl">Merhaba {user.name.split(" ")[0]}</h1>
      <p className="mt-2 text-ink-2">
        {hosgeldin ? "Hesabın hazır. İlk ligini oluşturarak başla." : leagues.length ? "Liglerin aşağıda. Birini seçip takımları ve maçları yönet." : "Henüz bir ligin yok. Aşağıdan ilkini oluştur."}
      </p>

      <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)]">
        <section aria-labelledby="liglerim">
          <h2 id="liglerim" className="mb-4 text-xl font-bold">Liglerim</h2>
          {leagues.length === 0 ? (
            <div className="rounded-[14px] border border-dashed border-line-2 px-6 py-12 text-center text-muted">
              Lig oluşturduğunda burada listelenir.
            </div>
          ) : (
            <ul className="surface divide-y divide-line overflow-hidden">
              {leagues.map((l) => (
                <li key={l.id}>
                  <Link href={`/panel/lig/${l.id}`} className="flex items-center gap-4 px-5 py-4 hover:bg-chalk/60">
                    <span className="display grid h-11 w-11 place-items-center rounded-xl text-white" style={{ background: l.color }} aria-hidden>
                      {l.short.slice(0, 3)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-bold">{l.name}</span>
                      <span className="block text-sm text-muted">
                        {l.teams} takım, {l.tournaments} turnuva, {l.played} maç
                      </span>
                    </span>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${l.published ? "bg-turf-soft text-turf-deep" : "bg-line text-ink-2"}`}>
                      {l.published ? "Yayında" : "Gizli"}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="yeni-lig" className="surface h-fit p-5">
          <h2 id="yeni-lig" className="flex items-center gap-2 text-lg font-bold">
            <Plus className="h-5 w-5 text-turf" aria-hidden /> Yeni lig
          </h2>
          <form action={createLeague} className="mt-4 space-y-4">
            <div>
              <label className="label" htmlFor="name">Lig adı</label>
              <input className="field" id="name" name="name" required minLength={3} maxLength={80} placeholder="Örn. Çarşamba Akşam Ligi" />
            </div>
            <div>
              <label className="label" htmlFor="city">Şehir</label>
              <input className="field" id="city" name="city" maxLength={60} placeholder="Örn. İzmir" />
            </div>
            <Submit pendingText="Oluşturuluyor" className="btn btn-primary w-full">Ligi oluştur</Submit>
            <p className="hint">Lig önce gizli oluşur. Hazır olduğunda ayarlardan yayınlarsın.</p>
          </form>
        </section>
      </div>
    </Container>
  );
}
