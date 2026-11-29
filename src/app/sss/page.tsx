import Link from "next/link";
import type { Metadata } from "next";
import { ChevronDown } from "lucide-react";
import { Container } from "@/components/ui";

export const metadata: Metadata = { title: "Sık sorulan sorular" };

const FAQ: [string, React.ReactNode][] = [
  ["Ligium ücretli mi?", "Hayır. Lig kurmak, takım ve oyuncu eklemek, turnuva oluşturmak ve sonuç girmek ücretsizdir."],
  ["Hangi turnuva formatları var?", "Lig usulü (tek veya çift devreli), eleme usulü (tek maç, beraberlikte penaltı) ve gruplar + eleme. Aynı ligde istediğin kadar turnuva açabilirsin."],
  ["Puan tablosunda eşitlik nasıl bozulur?", "Önce puana, sonra averaja (atılan eksi yenilen), sonra atılan gol sayısına bakılır. Galibiyet, beraberlik ve mağlubiyet puanlarını turnuva ayarlarından değiştirebilirsin."],
  ["Takım sayısı 8, 16 gibi değilse eleme ağacı nasıl kurulur?", "Ağaç bir üst 2'nin kuvvetine tamamlanır ve seri başları ilk turu bay geçer. Örneğin 6 takımda ilk iki seri başı doğrudan yarı finale çıkar."],
  ["Grup aşamasından sonra eleme turu nasıl oluşur?", "Grup maçları bitince turnuva yönetiminden \"Eleme ağacını oluştur\" düğmesine basarsın. Grup birincileri diğer grupların ikincileriyle çapraz eşleşir; aynı gruptan takımlar ilk turda karşılaşmaz."],
  ["Maç detaylarını girmek zorunlu mu?", "Hayır. Sadece skoru girmen tabloyu günceller. Golcü, asist ve kartları girersen maç raporu ve gol krallığı da oluşur."],
  ["Bir oyuncu takım değiştirirse ne olur?", "Takım yönetiminden oyuncuyu transfer edersin. Eski maçlardaki golleri eski takımında kalır, yeni maçlarda yeni takımıyla görünür."],
  ["Ligimi kimler görebilir?", "Lig ilk oluşturulduğunda gizlidir. Ayarlardan yayınladığında bağlantıya sahip herkes görebilir ve Ligler sayfasında listelenir. Taslak turnuvalar yayında olsa bile gizli kalır."],
  ["Fikstürü telefonuma ekleyebilir miyim?", "Evet. Turnuva sayfasındaki \"Takvime ekle\" düğmesi tüm maçları içeren bir takvim dosyası indirir; Google Takvim, Apple Takvim ve Outlook ile açılır."],
  [
    "Verilerimi nasıl silerim?",
    <>
      Ligini panelden silebilirsin. Hesabının tamamen silinmesi için <Link className="link" href="/yasal/veri-silme">veri silme</Link> sayfasındaki adımları izle.
    </>,
  ],
];

export default function FaqPage() {
  return (
    <Container className="py-14">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
        <div>
          <h1 className="display text-[clamp(2.8rem,6vw,4.4rem)]">Sık sorulan sorular</h1>
          <p className="mt-4 text-ink-2">
            Cevabı burada bulamadıysan <Link className="link" href="/iletisim">bize yaz</Link>.
          </p>
        </div>
        <div className="divide-y divide-line border-y border-line">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group py-1">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                {q}
                <ChevronDown className="h-5 w-5 shrink-0 text-muted transition-transform group-open:rotate-180" aria-hidden />
              </summary>
              <div className="pb-5 pr-8 text-ink-2">{a}</div>
            </details>
          ))}
        </div>
      </div>
    </Container>
  );
}
