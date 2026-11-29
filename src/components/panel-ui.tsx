"use client";

import { useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, AlertTriangle, X } from "lucide-react";

export function Submit({ children, pendingText, className = "btn btn-primary", confirm }: { children: React.ReactNode; pendingText?: string; className?: string; confirm?: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      className={className}
      disabled={pending}
      onClick={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
    >
      {pending ? pendingText ?? "Kaydediliyor" : children}
    </button>
  );
}

/** Shows ?ok= / ?hata= messages set by server actions, then strips them from the URL. */
export function Flash() {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const ok = sp.get("ok");
  const err = sp.get("hata");
  const [shown, setShown] = useState<{ ok: string | null; err: string | null }>({ ok, err });
  // Capture a new message from the URL during render.
  if ((ok || err) && (ok !== shown.ok || err !== shown.err)) setShown({ ok, err });

  useEffect(() => {
    if (!ok && !err) return;
    const next = new URLSearchParams(sp.toString());
    next.delete("ok");
    next.delete("hata");
    const qs = next.toString();
    router.replace(`${pathname}${qs ? `?${qs}` : ""}${window.location.hash}`, { scroll: false });
  }, [ok, err, sp, router, pathname]);

  useEffect(() => {
    if (!shown.ok) return;
    const t = setTimeout(() => setShown({ ok: null, err: null }), 4000);
    return () => clearTimeout(t);
  }, [shown.ok]);

  if (!shown.ok && !shown.err) return null;
  const isErr = !!shown.err;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-50 flex justify-center px-4">
      <div
        role={isErr ? "alert" : "status"}
        className={`rise pointer-events-auto flex max-w-lg items-start gap-3 rounded-xl px-4 py-3 text-sm shadow-[0_16px_40px_-12px_rgb(19_34_27/0.4)] ${isErr ? "bg-red text-white" : "bg-ink text-white"}`}
      >
        {isErr ? <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> : <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-yellow" aria-hidden />}
        <span className="flex-1">{shown.err ?? shown.ok}</span>
        <button type="button" onClick={() => setShown({ ok: null, err: null })} aria-label="Kapat" className="opacity-70 hover:opacity-100">
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export function ColorField({ name, label, defaultValue }: { name: string; label: string; defaultValue: string }) {
  const [v, setV] = useState(defaultValue);
  return (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      <div className="flex items-center gap-2">
        <input type="color" id={name} name={name} value={v} onChange={(e) => setV(e.target.value)} className="h-11 w-14 cursor-pointer rounded-md border border-line-2 bg-white p-1" />
        <span className="text-sm text-muted tnum">{v.toUpperCase()}</span>
      </div>
    </div>
  );
}
