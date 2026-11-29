import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { Logo } from "./ui";
import { NavMenu } from "./nav-menu";
import { publicDemo } from "@/lib/public-demo";

export async function SiteHeader() {
  const user = await currentUser();
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-chalk/90 backdrop-blur supports-[backdrop-filter]:bg-chalk/75">
      <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center gap-6 px-4 sm:px-6 lg:px-8">
        <Link href="/" aria-label="Ligium ana sayfa" className="shrink-0">
          <Logo />
        </Link>
        <NavMenu user={user ? { name: user.name } : null} demo={publicDemo} />
      </div>
    </header>
  );
}
