import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Container } from "@/components/ui";

// Template texts. Have them reviewed by a lawyer before going live.
const PAGES: Record<string, { title: string; body: React.ReactNode }> = {
  "kullanim-kosullari": {
    title: "Kullanım koşulları",
    body: (
      <>
        <p>Ligium&apos;u kullanarak bu koşulları kabul etmiş olursun.</p>
        <h2>Hesap</h2>
        <p>Hesabını oluştururken doğru bilgi vermek ve şifreni korumak senin sorumluluğundadır. Hesabın üzerinden yapılan işlemlerden sen sorumlusun.</p>
        <h2>İçerik</h2>
        <p>
          Girdiğin lig, takım, oyuncu ve maç bilgilerinin sahibi sensin. Bu içerikleri yayınlamak için gerekli izinlere (özellikle oyuncu
          adları ve fotoğrafları için) sahip olduğunu kabul edersin. <Link href="/yasal/yayin-kurallari">Yayın kurallarına</Link> aykırı
          içerikler bildirim olmaksızın kaldırılabilir.
        </p>
        <h2>Hizmet</h2>
        <p>Hizmet olduğu gibi sunulur. Kesintisiz çalışma veya veri kaybı yaşanmayacağı garanti edilmez; önemli verilerin kopyasını ayrıca saklamanı öneririz.</p>
        <h2>Değişiklikler</h2>
        <p>Bu koşullar güncellenebilir. Önemli değişiklikler sitede duyurulur.</p>
      </>
    ),
  },
  gizlilik: {
    title: "Gizlilik politikası",
    body: (
      <>
        <h2>Topladığımız veriler</h2>
        <ul>
          <li>Hesap bilgileri: ad, e-posta adresi ve şifrenin geri döndürülemez özeti.</li>
          <li>Senin girdiğin içerikler: lig, takım, oyuncu, maç ve fotoğraflar.</li>
          <li>İletişim formuyla gönderdiğin mesajlar.</li>
        </ul>
        <h2>Kullanım amacı</h2>
        <p>Veriler yalnızca hizmeti sunmak, hesabını korumak ve taleplerine yanıt vermek için kullanılır. Üçüncü taraflara satılmaz.</p>
        <h2>Saklama</h2>
        <p>Veriler hesabın açık olduğu sürece saklanır. Hesap veya lig silindiğinde ilgili veriler kalıcı olarak silinir.</p>
        <h2>Haklarınız</h2>
        <p>
          Verilerine erişme, düzeltme ve silme talebinde bulunabilirsin. Ayrıntılar için <Link href="/yasal/kvkk">KVKK aydınlatma metnine</Link> bak.
        </p>
      </>
    ),
  },
  kvkk: {
    title: "KVKK aydınlatma metni",
    body: (
      <>
        <p>6698 sayılı Kişisel Verilerin Korunması Kanunu kapsamında, veri sorumlusu sıfatıyla kişisel verilerin işlenmesine ilişkin bilgilendirme aşağıdadır.</p>
        <h2>İşlenen kişisel veriler</h2>
        <p>Kimlik (ad), iletişim (e-posta) ve kullanıcı tarafından girilen oyuncu bilgileri (ad, forma numarası, doğum yılı, fotoğraf).</p>
        <h2>İşleme amaçları ve hukuki sebep</h2>
        <p>Üyelik sözleşmesinin kurulması ve ifası, hizmetin sunulması ve bilgi güvenliğinin sağlanması (KVKK m.5/2-c ve m.5/2-f).</p>
        <h2>Aktarım</h2>
        <p>Kişisel veriler yurt içinde barındırılan sunucularda tutulur ve yasal zorunluluklar dışında üçüncü kişilere aktarılmaz.</p>
        <h2>Başvuru</h2>
        <p>
          KVKK m.11 kapsamındaki haklarını kullanmak için <Link href="/iletisim?konu=veri">iletişim formunu</Link> kullanabilirsin.
        </p>
      </>
    ),
  },
  cerezler: {
    title: "Çerez politikası",
    body: (
      <>
        <p>Ligium yalnızca oturumunu açık tutmak için tek bir zorunlu çerez kullanır (ligium_session). Reklam, takip veya analiz çerezi kullanılmaz.</p>
        <p>Ücretsiz araçlardaki veriler çerezde değil, tarayıcının yerel depolamasında tutulur ve sunucuya gönderilmez.</p>
      </>
    ),
  },
  "yayin-kurallari": {
    title: "Yayın kuralları",
    body: (
      <>
        <p>Herkese açık sayfalarda aşağıdaki içeriklere izin verilmez:</p>
        <ul>
          <li>Hakaret, nefret söylemi, ayrımcılık veya taciz içeren adlar ve açıklamalar</li>
          <li>Kişilerin izni olmadan yayınlanan fotoğraflar veya özel bilgiler</li>
          <li>Reklam, spam ve yanıltıcı içerik</li>
          <li>Telif hakkı veya marka hakkı ihlali içeren logolar ve görseller</li>
        </ul>
        <p>
          Kuralları ihlal eden bir sayfa görürsen <Link href="/iletisim?konu=sikayet">bize bildir</Link>.
        </p>
      </>
    ),
  },
  "veri-silme": {
    title: "Veri silme",
    body: (
      <>
        <h2>Lig verilerini silmek</h2>
        <p>Panelde ligi aç, Lig ayarları sekmesinin altındaki &quot;Ligi sil&quot; bölümünü kullan. Lig; takımları, oyuncuları, turnuvaları ve fotoğraflarıyla kalıcı olarak silinir.</p>
        <h2>Hesabını silmek</h2>
        <p>
          Hesabının tamamen silinmesi için kayıtlı e-posta adresinle <Link href="/iletisim?konu=veri">iletişim formundan</Link> talepte bulun.
          Talebin en geç 30 gün içinde sonuçlandırılır.
        </p>
        <h2>Bir oyuncu olarak</h2>
        <p>Adının veya fotoğrafının bir ligden kaldırılmasını istiyorsan önce lig organizatörüne başvur. Yanıt alamazsan bize yaz.</p>
      </>
    ),
  },
};

type P = { params: Promise<{ sayfa: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { sayfa } = await params;
  return { title: PAGES[sayfa]?.title ?? "Sayfa bulunamadı" };
}

export default async function LegalPage({ params }: P) {
  const { sayfa } = await params;
  const page = PAGES[sayfa];
  if (!page) notFound();
  return (
    <Container className="py-14">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,3fr)_minmax(0,9fr)]">
        <nav aria-label="Yasal sayfalar" className="order-2 lg:order-1">
          <ul className="space-y-1 text-sm">
            {Object.entries(PAGES).map(([k, v]) => (
              <li key={k}>
                <Link href={`/yasal/${k}`} aria-current={k === sayfa ? "page" : undefined} className={`block rounded-md px-3 py-2 ${k === sayfa ? "bg-paper font-semibold text-ink" : "text-muted hover:text-ink"}`}>
                  {v.title}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <article className="order-1 lg:order-2">
          <h1 className="display text-[clamp(2.4rem,5vw,3.8rem)]">{page.title}</h1>
          <div className="prose-ligium mt-6">{page.body}</div>
        </article>
      </div>
    </Container>
  );
}
