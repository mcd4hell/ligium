import Link from "next/link";
import type { Metadata } from "next";
import { Container } from "@/components/ui";

export const metadata: Metadata = { title: "Hakkında", description: "Ligium, amatör futbol ligleri ve turnuvaları için ücretsiz bir yönetim aracıdır." };

export default function About() {
  return (
    <Container className="py-14">
      <div className="grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <h1 className="display text-[clamp(2.8rem,6vw,4.6rem)]">Defter, kalem ve WhatsApp grubu yerine</h1>
        <div className="prose-ligium text-lg">
          <p>
            Amatör liglerde puan tablosu çoğu zaman birinin defterinde ya da bir tablo dosyasında tutulur. Skor yanlış yazılır, averaj
            elle hesaplanır, fikstür fotoğrafı gruba her hafta yeniden atılır.
          </p>
          <p>
            Ligium bu işi organizatörün üzerinden alır. Takımları ve oyuncuları bir kez girersin; fikstür, puan durumu, eleme ağacı, gol
            krallığı ve maç raporları skor girdikçe kendiliğinden oluşur. Oyuncular ve izleyiciler hepsini tek bir bağlantıdan takip eder.
          </p>
          <h2>Kimler için</h2>
          <ul>
            <li>Halı saha ve amatör lig organizatörleri</li>
            <li>Şirket içi turnuvalar ve okul ligleri</li>
            <li>Hafta sonu kupaları ve yaz turnuvaları</li>
          </ul>
          <h2>Ne yapabilirsin</h2>
          <ul>
            <li>Lig usulü, eleme usulü ve gruplar + eleme formatında turnuva kurmak</li>
            <li>Gol, asist, kendi kalesine gol, sarı ve kırmızı kartları dakikasıyla kaydetmek</li>
            <li>Takım kadrolarını fotoğraf ve forma numarasıyla tutmak, oyuncu transfer etmek</li>
            <li>Fikstürü telefon takvimine eklemek, sayfaları tek dokunuşla paylaşmak</li>
          </ul>
          <p className="mt-8">
            <Link href="/kayit" className="btn btn-primary no-underline">Ücretsiz lig kur</Link>
          </p>
        </div>
      </div>
    </Container>
  );
}
