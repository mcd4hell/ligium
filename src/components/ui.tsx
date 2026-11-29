import Link from "next/link";
import type { TeamLite } from "@/lib/types";

export function LogoMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect x="1" y="1" width="30" height="30" rx="8" fill="#17603F" />
      <path d="M16 3v26" stroke="#F3F5F0" strokeWidth="1.6" />
      <circle cx="16" cy="16" r="6.2" fill="none" stroke="#F3F5F0" strokeWidth="1.6" />
      <circle cx="16" cy="16" r="1.6" fill="#F2C230" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2">
      <LogoMark />
      <span className="display text-[1.65rem] tracking-tight text-ink">ligium</span>
    </span>
  );
}

function luminance(hex: string) {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function readableOn(hex: string) {
  try {
    return luminance(hex) > 0.45 ? "#13221B" : "#FFFFFF";
  } catch {
    return "#FFFFFF";
  }
}

/** Kit badge: two-tone diagonal split in the team's colours with its short code. */
export function TeamBadge({ team, size = 32 }: { team: Pick<TeamLite, "short" | "color1" | "color2"> | null; size?: number }) {
  if (!team) {
    return (
      <span
        className="inline-grid shrink-0 place-items-center rounded-md border border-dashed border-line-2 text-faint"
        style={{ width: size, height: size, fontSize: size * 0.34 }}
        aria-hidden="true"
      >
        ?
      </span>
    );
  }
  return (
    <span
      className="relative inline-grid shrink-0 place-items-center overflow-hidden rounded-md font-bold condensed ring-1 ring-black/10"
      style={{
        width: size,
        height: size,
        fontSize: Math.max(9, size * 0.32),
        background: `linear-gradient(135deg, ${team.color1} 0 62%, ${team.color2} 62% 100%)`,
        color: readableOn(team.color1),
      }}
      aria-hidden="true"
    >
      <span className="relative -translate-x-[8%] -translate-y-[6%] leading-none">{team.short.slice(0, 3)}</span>
    </span>
  );
}

export function TeamName({
  team,
  href,
  size = 28,
  className = "",
  bold = false,
}: {
  team: TeamLite | null;
  href?: string;
  size?: number;
  className?: string;
  bold?: boolean;
}) {
  const inner = (
    <>
      <TeamBadge team={team} size={size} />
      <span className={`truncate ${bold ? "font-semibold" : ""}`}>{team?.name ?? "Belirlenecek"}</span>
    </>
  );
  if (href && team)
    return (
      <Link href={href} className={`inline-flex min-w-0 items-center gap-2.5 hover:text-turf ${className}`}>
        {inner}
      </Link>
    );
  return <span className={`inline-flex min-w-0 items-center gap-2.5 ${team ? "" : "text-faint"} ${className}`}>{inner}</span>;
}

const FORM_STYLE: Record<string, string> = {
  G: "bg-win text-white",
  B: "bg-draw text-white",
  M: "bg-red text-white",
};
const FORM_TITLE: Record<string, string> = { G: "Galibiyet", B: "Beraberlik", M: "Mağlubiyet" };

export function FormPills({ form }: { form: string[] }) {
  if (!form.length) return <span className="text-faint">—</span>;
  return (
    <span className="inline-flex gap-1" aria-label={`Son maçlar: ${form.map((f) => FORM_TITLE[f]).join(", ")}`}>
      {form.map((f, i) => (
        <span key={i} title={FORM_TITLE[f]} className={`grid h-5 w-5 place-items-center rounded-[4px] text-[11px] font-bold ${FORM_STYLE[f]}`}>
          {f}
        </span>
      ))}
    </span>
  );
}

export function Breadcrumbs({ items }: { items: { href?: string; label: string }[] }) {
  return (
    <nav aria-label="Konum" className="text-sm text-muted">
      <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
        {items.map((it, i) => (
          <li key={i} className="inline-flex items-center gap-1.5">
            {i > 0 && <span aria-hidden="true" className="text-line-2">/</span>}
            {it.href ? (
              <Link href={it.href} className="hover:text-ink hover:underline">
                {it.label}
              </Link>
            ) : (
              <span className="text-ink-2" aria-current="page">{it.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function Container({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8 ${className}`}>{children}</div>;
}

export function SectionTitle({ children, action, id }: { children: React.ReactNode; action?: React.ReactNode; id?: string }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <h2 id={id} className="text-xl font-bold tracking-tight">{children}</h2>
      {action}
    </div>
  );
}

export function Empty({ title, children, action }: { title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="rounded-[14px] border border-dashed border-line-2 bg-paper/60 px-6 py-10 text-center">
      <p className="font-semibold">{title}</p>
      {children && <div className="mx-auto mt-1 max-w-md text-sm text-muted">{children}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function StatusPill({ status }: { status: string }) {
  const map: Record<string, [string, string]> = {
    draft: ["Taslak", "bg-line text-ink-2"],
    published: ["Devam ediyor", "bg-turf-soft text-turf-deep"],
    finished: ["Tamamlandı", "bg-ink text-white"],
    scheduled: ["Oynanacak", "bg-line text-ink-2"],
  };
  const [label, cls] = map[status] ?? [status, "bg-line"];
  return <span className={`inline-flex h-6 items-center rounded-full px-2.5 text-xs font-semibold ${cls}`}>{label}</span>;
}
