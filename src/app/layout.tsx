import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { publicDemo, publicDemoMessage } from "@/lib/public-demo";

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin", "latin-ext"],
  axes: ["wdth"],
  display: "swap",
});

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")),
  title: {
    default: "Ligium — Amatör lig ve turnuva yönetimi",
    template: "%s | Ligium",
  },
  description:
    "Ligini kur, takımları ve oyuncuları ekle, fikstürü otomatik oluştur. Puan tablosu, eleme ağacı ve maç raporları skor girdiğin anda güncellenir.",
  openGraph: { siteName: "Ligium", locale: "tr_TR", type: "website" },
};

export const viewport: Viewport = {
  themeColor: "#17603F",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className={`${archivo.variable} antialiased`}>
      <body className="min-h-dvh flex flex-col">
        <a
          href="#icerik"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-ink focus:px-4 focus:py-2 focus:text-white"
        >
          İçeriğe geç
        </a>
        <SiteHeader />
        {publicDemo && (
          <p className="bg-turf-soft px-4 py-2 text-center text-sm font-medium text-turf-deep">
            {publicDemoMessage}
          </p>
        )}
        <main id="icerik" className="flex-1">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
