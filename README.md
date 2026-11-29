# Ligium

Amatör futbol ligleri ve turnuvaları için yönetim sitesi: lig ve takım yönetimi, otomatik fikstür, puan tablosu, eleme ağacı, maç raporları, istatistikler ve üyeliksiz araçlar.

Ligium MIT lisansıyla açık kaynak olarak yayımlanır. Lisans metni için [LICENSE](LICENSE) dosyasına bak.

**Teknoloji:** Next.js 16 (App Router), React 19, Tailwind CSS 4, SQLite (Node'un yerleşik `node:sqlite` modülü). Harici veritabanı veya servis gerekmez. Tüm veri `data/` klasöründe durur.

## Özellikler

- Hesap: kayıt, giriş, çıkış (scrypt ile şifre özeti, httpOnly oturum çerezi, deneme sınırı)
- Lig: ad, şehir, kuruluş yılı, renk, açıklama, organizatör, sahalar, yayınla/gizle
- Takım: forma renkleri, kısaltma, kadro (numara, mevki, doğum yılı, fotoğraf), oyuncu transferi
- Turnuva formatları:
  - Lig usulü (tek/çift devre, puanlar ayarlanabilir)
  - Eleme usulü (2'nin kuvveti olmayan sayılarda bay geçme, beraberlikte penaltı, kazanan otomatik ilerler)
  - Gruplar + eleme (kura, çapraz eşleşmeyle eleme ağacı)
- Maç: skor, penaltı, tarih/saat, saha, not; gol, penaltı golü, kendi kalesine gol, asist, sarı/kırmızı kart
- Halka açık sayfalar: ligler, lig, turnuva (tablo, gruplar, eleme ağacı, fikstür, gol/asist/kart listeleri), maç raporu, takım sayfası
- Takvime ekle (.ics), paylaş düğmesi
- Ücretsiz araçlar (üyelik yok): puan tablosu, eleme ağacı, grup aşaması. Bağlantıyla paylaşma ve PNG indirme
- İletişim formu (mesajlar `messages` tablosunda), yasal sayfalar (KVKK dahil, şablon metin)

## Yerelde çalıştırma

Node.js 24 veya üstü gerekir.

```bash
npm ci
npm run dev          # http://localhost:3000
```

İlk açılışta veritabanı oluşur ve Kadıköy Akşam Ligi adlı örnek lig eklenir. Boş bir veritabanıyla başlamak için ilk çalıştırmadan önce `.env` içinde `SEED_DEMO=false` ayarla.

## Vercel kurulumu

[Ligium’u tarayıcıda dene](https://ligium.vercel.app/)

Vercel Marketplace’ten Turso’yu projeye bağla. Üretim ortamında `TURSO_DATABASE_URL` ve `TURSO_AUTH_TOKEN` tanımlı olduğunda Ligium, şemayı ilk bağlantıda oluşturur ve kayıtları, oturumları, ligleri ve oyuncu fotoğraflarını Turso’da saklar. Yeni canlı veritabanı boş başlar. Yerel SQLite dosyasındaki veriler, ayrı bir taşıma yapılana kadar yerelde kalır.

Vercel önizlemeleri, kimlik bilgisi olmayan dağıtımlar ve `LIGIUM_PUBLIC_DEMO=true` ile başlatılan sunucular kurgusal lig verilerini bellekte sunar. Hesaplar, yönetim paneli ve iletişim formu demo ortamında kapalıdır.

Demo modunu yerelde denemek için `LIGIUM_PUBLIC_DEMO=true` ile başlat.

Saha fotoğrafı Valeri Penchev’e aittir ve [Unsplash lisansı](https://unsplash.com/license) kapsamında kullanılır. [Fotoğrafın kaynağı](https://unsplash.com/photos/illuminated-soccer-field-at-night-from-above-xV88zsLG9Yg)

## VDS'e kurulum

Örnekler Ubuntu 22.04/24.04 içindir. `ligium.ornek.com` yerine kendi alan adını yaz ve alan adının A kaydını sunucunun IP adresine yönlendir.

### Seçenek A: Docker (önerilen)

```bash
# Sunucuda
sudo apt update && sudo apt install -y docker.io docker-compose-v2 nginx certbot python3-certbot-nginx
sudo mkdir -p /opt/ligium && sudo chown $USER /opt/ligium
# Proje dosyalarını /opt/ligium'a kopyala (git clone, scp veya rsync)
cd /opt/ligium
cp .env.example .env && nano .env      # SITE_URL'yi düzenle
docker compose up -d --build
```

### Seçenek B: Node + PM2

```bash
curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash -
sudo apt install -y nodejs nginx certbot python3-certbot-nginx sqlite3
sudo npm i -g pm2
cd /opt/ligium
cp .env.example .env && nano .env
npm ci && npm run build
pm2 start ecosystem.config.cjs && pm2 save && pm2 startup
```

### Nginx ve SSL

```bash
sudo cp deploy/nginx.conf /etc/nginx/sites-available/ligium
sudo nano /etc/nginx/sites-available/ligium      # server_name satırını düzenle
sudo ln -s /etc/nginx/sites-available/ligium /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d ligium.ornek.com
```

SSL kurulmadan, düz HTTP üzerinden test ediyorsan `.env` içinde `COOKIE_SECURE=false` olmalı; yoksa tarayıcı oturum çerezini kaydetmez ve giriş yapılamaz. SSL kurduktan sonra `true` yapıp uygulamayı yeniden başlat.

Nginx'teki `Host` ve `X-Forwarded-*` başlıkları zorunludur: Next.js form işlemlerinde (server actions) isteğin geldiği adresi kontrol eder. Bu başlıklar eksikse formlar hata verir.

### Yedekleme

Tüm veri `data/ligium.db` ve `data/uploads/` içindedir.

```bash
chmod +x deploy/backup.sh
crontab -e     # ekle: 0 4 * * * /opt/ligium/deploy/backup.sh
```

### Güncelleme

```bash
cd /opt/ligium
# yeni dosyaları kopyala, sonra:
docker compose up -d --build           # Docker
npm ci && npm run build && pm2 reload ligium   # PM2
```

Veritabanı şeması `CREATE TABLE IF NOT EXISTS` ile kurulur. Mevcut veriler güncellemede korunur.

## Ortam değişkenleri

| Değişken | Varsayılan | Açıklama |
|---|---|---|
| `SITE_URL` | `http://localhost:3000` | Sitenin herkese açık adresi |
| `COOKIE_SECURE` | `false` | HTTPS'te `true` olmalı |
| `DATA_DIR` | `./data` | Veritabanı ve fotoğraf klasörü |
| `SEED_DEMO` | `true` | Boş veritabanında demo lig oluşturulsun mu |
| `PORT` | `3000` | Uygulama portu |

## Klasör yapısı

```
src/app/              sayfalar (ligler, panel, araclar, yasal ...)
src/app/actions/      sunucu işlemleri (giriş, lig/takım/maç yönetimi)
src/components/       arayüz bileşenleri, araçlar
src/lib/db.ts         SQLite bağlantısı ve şema
src/lib/tournament.ts fikstür üretimi, eleme ağacı ilerletme, gruplar
src/lib/standings.ts  puan tablosu hesabı
src/lib/seed.ts       demo verisi
deploy/               nginx ayarı, yedekleme betiği
```

## Notlar

- Yasal sayfalardaki metinler şablondur. Yayına almadan önce bir hukukçuya kontrol ettir.
- İletişim formundan gelen mesajlar e-postayla gönderilmez; `messages` tablosunda durur: `sqlite3 data/ligium.db "select * from messages order by id desc limit 20;"`
