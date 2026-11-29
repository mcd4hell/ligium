import Link from "next/link";
import type { Metadata } from "next";
import { Search } from "lucide-react";
import { Container, Empty } from "@/components/ui";
import { publicLeagues } from "@/lib/queries";
import { fmtDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "Ligler",
  description: "Ligium'da yayınlanan amatör futbol ligleri ve turnuvaları.",
};

export default async function LeaguesPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const leagues = publicLeagues(q);
  return (
    <Container className="py-12">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="display text-[clamp(2.6rem,6vw,4.2rem)]">Ligler</h1>
          <p className="mt-2 text-ink-2">Yayındaki ligleri takip et; tabloya, fikstüre ve maç raporlarına göz at.</p>
        </div>
        <form className="relative w-full max-w-sm" role="search">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" aria-hidden />
          <label htmlFor="q" className="sr-only">Lig ara</label>
          <input id="q" name="q" defaultValue={q} placeholder="Lig adı veya şehir" className="field pl-9" />
        </form>
      </div>

      <div className="mt-10">
        {leagues.length === 0 ? (
          <Empty
            title={q ? `"${q}" için lig bulunamadı` : "Henüz yayında lig yok"}
            action={<Link href="/kayit" className="btn btn-primary">İlk ligi sen kur</Link>}
          >
            {q ? "Farklı bir kelimeyle ara ya da kendi ligini kur." : "Ligini oluşturup yayınladığında burada listelenir."}
          </Empty>
        ) : (
          <ul className="grid gap-px overflow-hidden rounded-[14px] border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
            {leagues.map((l) => (
              <li key={l.id} className="bg-paper">
                <Link href={`/ligler/${l.slug}`} className="group flex h-full flex-col p-5 hover:bg-chalk/60">
                  <div className="flex items-center gap-3">
                    <span
                      className="display grid h-12 w-12 shrink-0 place-items-center rounded-xl text-lg text-white"
                      style={{ background: l.color }}
                      aria-hidden
                    >
                      {l.short.slice(0, 3)}
                    </span>
                    <div className="min-w-0">
                      <h2 className="truncate font-bold group-hover:text-turf">{l.name}</h2>
                      <p className="text-sm text-muted">{[l.city, l.founded ? `${l.founded}'ten beri` : null].filter(Boolean).join(", ")}</p>
                    </div>
                  </div>
                  <dl className="mt-5 grid grid-cols-3 gap-2 text-sm">
                    <div>
                      <dt className="text-muted">Turnuva</dt>
                      <dd className="font-semibold tnum">{l.tournaments}</dd>
                    </div>
                    <div>
                      <dt className="text-muted">Takım</dt>
                      <dd className="font-semibold tnum">{l.teams}</dd>
                    </div>
                    <div>
                      <dt className="text-muted">Maç</dt>
                      <dd className="font-semibold tnum">{l.played}</dd>
                    </div>
                  </dl>
                  {l.last_match && <p className="mt-4 text-xs text-faint">Son maç {fmtDate(l.last_match)}</p>}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Container>
  );
}
