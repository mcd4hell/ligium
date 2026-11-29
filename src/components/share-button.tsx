"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";

export function ShareButton({ title, url, className = "" }: { title: string; url?: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  async function share() {
    const href = url ? new URL(url, window.location.origin).toString() : window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, url: href });
        return;
      } catch {
        /* user cancelled — fall through to copy */
      }
    }
    await navigator.clipboard.writeText(href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  return (
    <button type="button" onClick={share} className={`btn btn-ghost btn-sm ${className}`} aria-live="polite">
      {copied ? <Check className="h-4 w-4 text-win" aria-hidden /> : <Share2 className="h-4 w-4" aria-hidden />}
      {copied ? "Bağlantı kopyalandı" : "Paylaş"}
    </button>
  );
}
