import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignupForm } from "@/components/auth-forms";
import { AuthShell } from "@/components/auth-shell";
import { currentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Kayıt ol" };

export default async function SignupPage() {
  if (await currentUser()) redirect("/panel");
  return (
    <AuthShell title="Ligini ücretsiz kur" text="Hesap oluştur, ilk ligini birkaç dakikada yayına al.">
      <SignupForm />
    </AuthShell>
  );
}
