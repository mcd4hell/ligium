import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth-forms";
import { AuthShell } from "@/components/auth-shell";
import { currentUser } from "@/lib/auth";
import { publicDemo } from "@/lib/public-demo";

export const metadata: Metadata = { title: "Giriş yap" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (publicDemo) redirect("/");
  if (await currentUser()) redirect("/panel");
  const { next } = await searchParams;
  return (
    <AuthShell title="Tekrar hoş geldin" text="Liglerini ve maçlarını yönetmek için giriş yap.">
      <LoginForm next={next} />
    </AuthShell>
  );
}
