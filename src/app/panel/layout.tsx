import Link from "next/link";
import { Suspense } from "react";
import { LogOut } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { logout } from "@/app/actions/auth";
import { Flash } from "@/components/panel-ui";

export const metadata = { title: "Panel", robots: { index: false } };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <>
      <div className="border-b border-line bg-ink text-white">
        <div className="mx-auto flex h-11 w-full max-w-[1200px] items-center justify-between gap-4 px-4 text-sm sm:px-6 lg:px-8">
          <Link href="/panel" className="font-semibold hover:text-yellow">Yönetim paneli</Link>
          <div className="flex items-center gap-4">
            <span className="hidden text-white/70 sm:inline">{user.email}</span>
            <form action={logout}>
              <button className="inline-flex items-center gap-1.5 text-white/80 hover:text-white">
                <LogOut className="h-4 w-4" aria-hidden /> Çıkış yap
              </button>
            </form>
          </div>
        </div>
      </div>
      {children}
      <Suspense>
        <Flash />
      </Suspense>
    </>
  );
}
