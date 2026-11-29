"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login, signup } from "@/app/actions/auth";

export function FormError({ msg }: { msg?: string }) {
  if (!msg) return null;
  return (
    <p role="alert" className="rounded-md border border-[#efc2bb] bg-red-soft px-3 py-2 text-sm text-[#8f2a1e]">
      {msg}
    </p>
  );
}

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action} className="space-y-4">
      <FormError msg={state?.error} />
      <input type="hidden" name="next" value={next ?? ""} />
      <div>
        <label className="label" htmlFor="email">E-posta</label>
        <input className="field" id="email" name="email" type="email" autoComplete="email" required defaultValue={state?.fields?.email} />
      </div>
      <div>
        <label className="label" htmlFor="password">Şifre</label>
        <input className="field" id="password" name="password" type="password" autoComplete="current-password" required />
      </div>
      <button className="btn btn-primary w-full" disabled={pending}>
        {pending ? "Giriş yapılıyor" : "Giriş yap"}
      </button>
      <p className="text-center text-sm text-muted">
        Hesabın yok mu? <Link href="/kayit" className="link">Ücretsiz kayıt ol</Link>
      </p>
    </form>
  );
}

export function SignupForm() {
  const [state, action, pending] = useActionState(signup, undefined);
  return (
    <form action={action} className="space-y-4">
      <FormError msg={state?.error} />
      <div>
        <label className="label" htmlFor="name">Adın veya organizasyon adı</label>
        <input className="field" id="name" name="name" autoComplete="name" required maxLength={80} defaultValue={state?.fields?.name} />
      </div>
      <div>
        <label className="label" htmlFor="email">E-posta</label>
        <input className="field" id="email" name="email" type="email" autoComplete="email" required defaultValue={state?.fields?.email} />
      </div>
      <div>
        <label className="label" htmlFor="password">Şifre</label>
        <input className="field" id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />
        <p className="hint">En az 8 karakter.</p>
      </div>
      <label className="flex items-start gap-2.5 text-sm text-ink-2">
        <input type="checkbox" name="accept" className="mt-1 h-4 w-4 accent-[#17603F]" required />
        <span>
          <Link href="/yasal/kullanim-kosullari" className="link" target="_blank">Kullanım koşullarını</Link> ve{" "}
          <Link href="/yasal/gizlilik" className="link" target="_blank">gizlilik politikasını</Link> okudum, kabul ediyorum.
        </span>
      </label>
      <button className="btn btn-primary w-full" disabled={pending}>
        {pending ? "Hesap oluşturuluyor" : "Hesap oluştur"}
      </button>
      <p className="text-center text-sm text-muted">
        Zaten hesabın var mı? <Link href="/giris" className="link">Giriş yap</Link>
      </p>
    </form>
  );
}
