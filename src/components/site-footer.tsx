import Link from "next/link";
import { Logo } from "./ui";
import { publicDemo } from "@/lib/public-demo";

const COLS = [
  {
    title: "Ürün",
    links: [
      ["/ligler", "Ligler"],
      ["/kayit", "Lig kur"],
      ["/hakkinda", "Hakkında"],
      ["/sss", "Sık sorulan sorular"],
    ],
  },
  {
    title: "Ücretsiz araçlar",
    links: [
      ["/araclar/puan-tablosu", "Puan tablosu"],
      ["/araclar/eleme-agaci", "Eleme ağacı"],
      ["/araclar/grup-asamasi", "Grup aşaması"],
    ],
  },
  {
    title: "Yasal",
    links: [
      ["/yasal/kullanim-kosullari", "Kullanım koşulları"],
      ["/yasal/gizlilik", "Gizlilik politikası"],
      ["/yasal/kvkk", "KVKK aydınlatma metni"],
      ["/yasal/cerezler", "Çerez politikası"],
      ["/yasal/yayin-kurallari", "Yayın kuralları"],
      ["/yasal/veri-silme", "Veri silme"],
      ["/iletisim?konu=sikayet", "İhlal bildir"],
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-line bg-paper">
      <div className="mx-auto grid w-full max-w-[1200px] gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_repeat(3,1fr)] lg:px-8">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-sm text-muted">
            Amatör futbol ligleri ve turnuvaları için fikstür, puan tablosu ve maç raporları.
          </p>
          <Link href="/iletisim" className="mt-4 inline-block text-sm font-semibold text-turf hover:underline">
            Bize yaz
          </Link>
        </div>
        {COLS.map((c) => (
          <div key={c.title}>
            <h2 className="text-sm font-semibold text-ink">{c.title}</h2>
            <ul className="mt-3 space-y-2">
              {c.links.filter(([href]) => !publicDemo || href !== "/kayit").map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className="text-sm text-muted hover:text-ink">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex w-full max-w-[1200px] flex-wrap justify-between gap-2 px-4 py-5 text-xs text-faint sm:px-6 lg:px-8">
          <span>© {new Date().getFullYear()} Ligium</span>
          <span>Yalnızca oturum için zorunlu çerez kullanılır.</span>
        </div>
      </div>
    </footer>
  );
}
