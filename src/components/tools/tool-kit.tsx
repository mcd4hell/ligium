"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Download, Link2, RotateCcw } from "lucide-react";

function toB64(s: string) {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function fromB64(s: string) {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

/** State that survives reloads (localStorage) and can be shared via the URL hash. */
export function useToolState<T>(key: string, initial: T, validate: (x: unknown) => x is T) {
  const [state, setState] = useState<T>(initial);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let loaded: unknown = null;
    const m = window.location.hash.match(/^#v=(.+)$/);
    if (m) {
      try {
        loaded = JSON.parse(fromB64(m[1]));
      } catch {
        /* ignore malformed link */
      }
    }
    if (!loaded) {
      try {
        loaded = JSON.parse(localStorage.getItem(key) ?? "null");
      } catch {
        /* ignore */
      }
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (loaded && validate(loaded)) setState(loaded);
    setReady(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => {
    if (ready) localStorage.setItem(key, JSON.stringify(state));
  }, [key, state, ready]);
  return [state, setState, ready] as const;
}

export function shareUrl(state: unknown) {
  const url = new URL(window.location.href);
  url.hash = `v=${toB64(JSON.stringify(state))}`;
  return url.toString();
}

export function ToolActions({ state, exportRef, filename, onReset, dark = false }: { state: unknown; exportRef: React.RefObject<HTMLElement | null>; filename: string; onReset: () => void; dark?: boolean }) {
  const ghost = dark ? "btn btn-sm border border-white/25 text-white hover:bg-white/10" : "btn btn-ghost btn-sm";
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  async function copy() {
    const url = shareUrl(state);
    history.replaceState(null, "", url);
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      window.prompt("Bağlantıyı kopyala:", url);
    }
    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2200);
  }

  async function png() {
    if (!exportRef.current) return;
    setBusy(true);
    try {
      const { toPng } = await import("html-to-image");
      const dataUrl = await toPng(exportRef.current, { pixelRatio: 2, backgroundColor: "#ffffff", cacheBust: true });
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `${filename}.png`;
      a.click();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" className={ghost} onClick={copy} aria-live="polite">
        {copied ? <Check className={`h-4 w-4 ${dark ? "text-yellow" : "text-win"}`} aria-hidden /> : <Link2 className="h-4 w-4" aria-hidden />}
        {copied ? "Bağlantı kopyalandı" : "Bağlantıyı kopyala"}
      </button>
      <button type="button" className={ghost} onClick={png} disabled={busy}>
        <Download className="h-4 w-4" aria-hidden /> {busy ? "Hazırlanıyor" : "PNG indir"}
      </button>
      <button
        type="button"
        className={`btn btn-sm ${dark ? "text-white/60 hover:text-white" : "text-muted hover:text-red"}`}
        onClick={() => {
          if (window.confirm("Tüm veriler silinip baştan başlansın mı?")) {
            history.replaceState(null, "", window.location.pathname);
            onReset();
          }
        }}
      >
        <RotateCcw className="h-4 w-4" aria-hidden /> Sıfırla
      </button>
    </div>
  );
}

export function TeamListEditor({ teams, onChange, min = 2, max = 32, placeholder = "Takım adı" }: { teams: string[]; onChange: (t: string[]) => void; min?: number; max?: number; placeholder?: string }) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const names = draft
      .split(/\n|,/)
      .map((s) => s.trim())
      .filter(Boolean)
      .filter((n) => !teams.includes(n));
    if (!names.length) return;
    onChange([...teams, ...names].slice(0, max));
    setDraft("");
  };
  return (
    <div>
      <div className="flex gap-2">
        <label htmlFor="team-draft" className="sr-only">{placeholder}</label>
        <input
          id="team-draft"
          className="field"
          value={draft}
          placeholder={`${placeholder} (virgülle birden fazla)`}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
        />
        <button type="button" className="btn btn-primary" onClick={add} disabled={teams.length >= max}>
          Ekle
        </button>
      </div>
      <ul className="mt-3 flex flex-wrap gap-1.5">
        {teams.map((t, i) => (
          <li key={t} className="inline-flex items-center gap-1 rounded-full border border-line-2 bg-white py-1 pl-3 pr-1 text-sm">
            <span className="text-faint tnum">{i + 1}.</span> {t}
            <button
              type="button"
              aria-label={`${t} takımını çıkar`}
              className="grid h-6 w-6 place-items-center rounded-full text-muted hover:bg-red-soft hover:text-red"
              onClick={() => onChange(teams.filter((x) => x !== t))}
              disabled={teams.length <= min}
            >
              ×
            </button>
          </li>
        ))}
      </ul>
      <p className="hint">{teams.length}/{max} takım</p>
    </div>
  );
}

export function ScoreInput({ value, onChange, label, small = false }: { value: number | null; onChange: (v: number | null) => void; label: string; small?: boolean }) {
  return (
    <input
      aria-label={label}
      type="number"
      inputMode="numeric"
      min={0}
      max={99}
      value={value ?? ""}
      onChange={(e) => {
        const v = e.target.value;
        onChange(v === "" ? null : Math.max(0, Math.min(99, Math.trunc(Number(v)))));
      }}
      className={`${small ? "h-7 w-9 text-sm" : "h-9 w-11 text-base"} rounded-md border border-line-2 bg-white text-center font-bold tnum focus:border-turf focus:outline-none focus:ring-2 focus:ring-turf/20`}
    />
  );
}

export function ToolHeader({ title, text }: { title: string; text: string }) {
  return (
    <div className="mb-8">
      <h1 className="display text-[clamp(2.4rem,5vw,3.8rem)]">{title}</h1>
      <p className="mt-2 max-w-2xl text-ink-2">{text}</p>
    </div>
  );
}

export const PALETTE = ["#1B4F8F", "#C8312B", "#0F7A5A", "#6B2D8A", "#E8A317", "#2B2B2B", "#8A1C3B", "#2A9BD6", "#3F6212", "#B45309", "#0E7490", "#BE185D", "#4338CA", "#15803D", "#9F1239", "#57534E"];

export function toolTeam(name: string, i: number) {
  const words = name.trim().split(/\s+/);
  const short = (words.length >= 2 ? words[0][0] + words[1][0] + (words[2]?.[0] ?? "") : name.slice(0, 3)).toLocaleUpperCase("tr-TR");
  return { short, color1: PALETTE[i % PALETTE.length], color2: "#FFFFFF" };
}
