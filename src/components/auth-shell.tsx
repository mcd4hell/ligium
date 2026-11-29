import { Check } from "lucide-react";

export function AuthShell({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto grid w-full max-w-[1200px] gap-12 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-20">
      <div className="hidden lg:block">
        <h2 className="display text-6xl">
          Fikstür, tablo,
          <br />
          rapor. Tek yerde.
        </h2>
        <ul className="mt-8 space-y-3 text-ink-2">
          {[
            "Sınırsız lig, takım ve oyuncu",
            "Lig, eleme ve grup + eleme formatları",
            "Gol, asist ve kart istatistikleri",
            "Takvime eklenebilir fikstür",
          ].map((x) => (
            <li key={x} className="flex items-center gap-3">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-turf-soft text-turf">
                <Check className="h-4 w-4" aria-hidden />
              </span>
              {x}
            </li>
          ))}
        </ul>
      </div>
      <div className="surface mx-auto w-full max-w-md p-6 sm:p-8">
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="mb-6 mt-1 text-muted">{text}</p>
        {children}
      </div>
    </div>
  );
}
