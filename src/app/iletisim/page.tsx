import { Suspense } from "react";
import type { Metadata } from "next";
import { Container } from "@/components/ui";
import { Flash, Submit } from "@/components/panel-ui";
import { sendMessage } from "@/app/actions/panel";
import { publicDemo } from "@/lib/public-demo";

export const metadata: Metadata = { title: "İletişim" };

const TOPICS: [string, string][] = [
  ["genel", "Genel soru"],
  ["destek", "Teknik destek"],
  ["oneri", "Öneri"],
  ["sikayet", "İçerik ihlali bildirimi"],
  ["veri", "Veri silme talebi"],
];

export default async function Contact({ searchParams }: { searchParams: Promise<{ konu?: string }> }) {
  if (publicDemo) {
    return (
      <Container className="py-14">
        <h1 className="display text-5xl">İletişim</h1>
        <p className="mt-4 max-w-xl text-ink-2">
          Demo için hata ve önerilerini GitHub üzerinden paylaşabilirsin.
        </p>
        <a href="https://github.com/mcd4hell/ligium/issues" className="btn btn-primary mt-6">GitHub Issues</a>
      </Container>
    );
  }
  const { konu = "genel" } = await searchParams;
  return (
    <Container className="py-14">
      <div className="grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div>
          <h1 className="display text-[clamp(2.8rem,6vw,4.4rem)]">Bize yaz</h1>
          <p className="mt-4 max-w-md text-ink-2">
            Soru, öneri ya da bir sayfadaki uygunsuz içerik bildirimi için formu doldur. İhlal bildiriminde ilgili sayfanın bağlantısını
            mesaja eklemeyi unutma.
          </p>
        </div>
        <form action={sendMessage} className="surface space-y-4 p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="name">Adın</label>
              <input className="field" id="name" name="name" required minLength={2} maxLength={80} autoComplete="name" />
            </div>
            <div>
              <label className="label" htmlFor="email">E-posta</label>
              <input className="field" id="email" name="email" type="email" required maxLength={120} autoComplete="email" />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="topic">Konu</label>
            <select className="field" id="topic" name="topic" defaultValue={TOPICS.some(([k]) => k === konu) ? konu : "genel"}>
              {TOPICS.map(([k, l]) => (
                <option key={k} value={k}>{l}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="body">Mesaj</label>
            <textarea className="field" id="body" name="body" rows={6} required minLength={10} maxLength={4000} />
          </div>
          <div className="hidden" aria-hidden>
            <label htmlFor="website">Web sitesi</label>
            <input id="website" name="website" tabIndex={-1} autoComplete="off" />
          </div>
          <Submit pendingText="Gönderiliyor">Mesajı gönder</Submit>
        </form>
      </div>
      <Suspense>
        <Flash />
      </Suspense>
    </Container>
  );
}
