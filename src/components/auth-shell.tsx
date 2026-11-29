import { Check } from "lucide-react";

export function AuthShell({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto grid w-full max-w-[1200px] items-stretch gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:px-8 lg:py-16">
      <div className="auth-photo hidden min-h-[30rem] flex-col justify-end rounded-xl p-9 text-white lg:flex">
        <h2 className="display max-w-[14ch] text-6xl">
          Takımın hazırsa fikstür burada.
        </h2>
        <ul className="mt-7 space-y-3 text-[#e4ebe0]">
          {[
            "Lig, takım ve oyuncu yönetimi",
            "Lig, eleme ve grup + eleme formatları",
            "Gol, asist ve kart istatistikleri",
            "Takvime eklenebilir fikstür",
          ].map((x) => (
            <li key={x} className="flex items-center gap-3">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-yellow text-ink">
                <Check className="h-4 w-4" aria-hidden />
              </span>
              {x}
            </li>
          ))}
        </ul>
      </div>
      <div className="surface mx-auto w-full max-w-md self-center p-6 sm:p-9">
        <h1 className="display text-4xl">{title}</h1>
        <p className="mb-7 mt-3 text-muted">{text}</p>
        {children}
      </div>
    </div>
  );
}
