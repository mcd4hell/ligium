"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Menu, X, Table2, GitFork, LayoutGrid } from "lucide-react";

const TOOLS = [
  { href: "/araclar/puan-tablosu", label: "Puan tablosu hesaplayıcı", desc: "Skorları gir, tablo kendini sıralasın", icon: Table2 },
  { href: "/araclar/eleme-agaci", label: "Eleme ağacı oluşturucu", desc: "4 ila 32 takımlık kupa ağacı", icon: GitFork },
  { href: "/araclar/grup-asamasi", label: "Grup aşaması oluşturucu", desc: "Kura çek, grupları oynat", icon: LayoutGrid },
];

const LINKS = [
  { href: "/ligler", label: "Ligler" },
  { href: "/hakkinda", label: "Hakkında" },
  { href: "/sss", label: "SSS" },
  { href: "/iletisim", label: "İletişim" },
];

export function NavMenu({ user, demo }: { user: { name: string } | null; demo: boolean }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [tools, setTools] = useState(false);
  const toolsRef = useRef<HTMLDivElement>(null);

  // Close menus when the route changes (state reset during render, no effect needed).
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
    setTools(false);
  }

  useEffect(() => {
    if (!tools) return;
    const onDoc = (e: MouseEvent) => {
      if (!toolsRef.current?.contains(e.target as Node)) setTools(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setTools(false);
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [tools]);

  const active = (href: string) => pathname === href || pathname.startsWith(href + "/");
  const linkCls = (href: string) =>
    `rounded-md px-3 py-2 text-[0.95rem] font-medium transition-colors ${active(href) ? "text-ink" : "text-muted hover:text-ink"}`;

  return (
    <>
      <nav aria-label="Ana menü" className="hidden flex-1 items-center gap-1 md:flex">
        <Link href="/ligler" className={linkCls("/ligler")} aria-current={active("/ligler") ? "page" : undefined}>
          Ligler
        </Link>
        <div ref={toolsRef} className="relative">
          <button
            type="button"
            className={`${linkCls("/araclar")} inline-flex items-center gap-1`}
            aria-expanded={tools}
            aria-haspopup="true"
            onClick={() => setTools((v) => !v)}
          >
            Araçlar <ChevronDown className={`h-4 w-4 transition-transform ${tools ? "rotate-180" : ""}`} aria-hidden />
          </button>
          {tools && (
            <div className="absolute left-0 top-full mt-2 w-80 rounded-[14px] border border-line bg-paper p-2 shadow-[0_12px_40px_-12px_rgb(19_34_27/0.25)] rise">
              {TOOLS.map((t) => (
                <Link key={t.href} href={t.href} className="flex gap-3 rounded-lg p-3 hover:bg-chalk">
                  <t.icon className="mt-0.5 h-5 w-5 shrink-0 text-turf" aria-hidden />
                  <span>
                    <span className="block font-semibold">{t.label}</span>
                    <span className="block text-sm text-muted">{t.desc}</span>
                  </span>
                </Link>
              ))}
              <p className="px-3 pb-2 pt-1 text-xs text-faint">Üyelik gerekmez.</p>
            </div>
          )}
        </div>
        {LINKS.slice(1).map((l) => (
          <Link key={l.href} href={l.href} className={linkCls(l.href)} aria-current={active(l.href) ? "page" : undefined}>
            {l.label}
          </Link>
        ))}
      </nav>

      <div className="ml-auto hidden items-center gap-2 md:flex">
        {demo ? (
          <a href="https://github.com/mcd4hell/ligium" className="btn btn-ghost btn-sm">Kaynak kodu</a>
        ) : user ? (
          <>
            <span className="max-w-40 truncate text-sm text-muted">{user.name}</span>
            <Link href="/panel" className="btn btn-primary btn-sm">
              Panelim
            </Link>
          </>
        ) : (
          <>
            <Link href="/giris" className="btn btn-sm text-ink hover:bg-paper">
              Giriş yap
            </Link>
            <Link href="/kayit" className="btn btn-primary btn-sm">
              Ücretsiz lig kur
            </Link>
          </>
        )}
      </div>

      <button
        type="button"
        className="ml-auto grid h-10 w-10 place-items-center rounded-md md:hidden"
        aria-label={open ? "Menüyü kapat" : "Menüyü aç"}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
      </button>

      {open && (
        <div className="fixed inset-x-0 top-16 bottom-0 z-40 overflow-y-auto border-t border-line bg-chalk px-4 pb-10 pt-4 md:hidden">
          <nav aria-label="Mobil menü" className="flex flex-col">
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} className="border-b border-line py-3.5 text-lg font-semibold">
                {l.label}
              </Link>
            ))}
            <p className="mt-6 mb-1 text-sm font-semibold text-muted">Ücretsiz araçlar</p>
            {TOOLS.map((t) => (
              <Link key={t.href} href={t.href} className="flex items-center gap-3 py-2.5">
                <t.icon className="h-5 w-5 text-turf" aria-hidden />
                {t.label}
              </Link>
            ))}
            <div className="mt-8 grid gap-2">
              {demo ? (
                <a href="https://github.com/mcd4hell/ligium" className="btn btn-ghost">Kaynak kodu</a>
              ) : user ? (
                <Link href="/panel" className="btn btn-primary">Panelim</Link>
              ) : (
                <>
                  <Link href="/kayit" className="btn btn-primary">Ücretsiz lig kur</Link>
                  <Link href="/giris" className="btn btn-ghost">Giriş yap</Link>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </>
  );
}
