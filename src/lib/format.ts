const TR_MAP: Record<string, string> = {
  ç: "c", Ç: "c", ğ: "g", Ğ: "g", ı: "i", I: "i", İ: "i", ö: "o", Ö: "o", ş: "s", Ş: "s", ü: "u", Ü: "u",
};

export function slugify(input: string): string {
  return input
    .replace(/[çÇğĞıIİöÖşŞüÜ]/g, (c) => TR_MAP[c] ?? c)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "x";
}

export function shortCode(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[1][0] + (words[2]?.[0] ?? "")).toLocaleUpperCase("tr-TR");
  return name.slice(0, 3).toLocaleUpperCase("tr-TR");
}

const MONTHS = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];
const MONTHS_LONG = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
const DAYS = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];

function parse(iso: string) {
  const [d, t] = iso.split("T");
  const [y, m, day] = d.split("-").map(Number);
  const [hh, mm] = (t ?? "00:00").split(":").map(Number);
  return { y, m, day, hh, mm, date: new Date(Date.UTC(y, m - 1, day)) };
}

export function fmtDate(iso?: string | null): string {
  if (!iso) return "Tarih yok";
  const p = parse(iso);
  return `${p.day} ${MONTHS[p.m - 1]} ${p.y}`;
}

export function fmtDateLong(iso?: string | null): string {
  if (!iso) return "Tarih belirlenmedi";
  const p = parse(iso);
  return `${p.day} ${MONTHS_LONG[p.m - 1]} ${p.y}, ${DAYS[p.date.getUTCDay()]}`;
}

export function fmtDayMonth(iso?: string | null): string {
  if (!iso) return "—";
  const p = parse(iso);
  return `${p.day} ${MONTHS[p.m - 1]}`;
}

export function fmtTime(iso?: string | null): string {
  if (!iso || !iso.includes("T")) return "";
  return iso.split("T")[1].slice(0, 5);
}

export function addDays(dateIso: string, days: number): string {
  const p = parse(dateIso);
  const d = new Date(Date.UTC(p.y, p.m - 1, p.day + days));
  return d.toISOString().slice(0, 10);
}

export function todayIso(): string {
  const d = new Date();
  const tz = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - tz).toISOString().slice(0, 16);
}

export function koRoundName(size: number | null | undefined): string {
  switch (size) {
    case 2: return "Final";
    case 4: return "Yarı final";
    case 8: return "Çeyrek final";
    case 16: return "Son 16";
    case 32: return "Son 32";
    case 64: return "Son 64";
    default: return "Eleme turu";
  }
}

export const FORMAT_LABEL: Record<string, string> = {
  league: "Lig usulü",
  knockout: "Eleme usulü",
  groups: "Gruplar + eleme",
};

export const POSITION_LABEL: Record<string, string> = {
  GK: "Kaleci",
  DF: "Defans",
  MF: "Orta saha",
  FW: "Forvet",
};

export const POSITION_PLURAL: Record<string, string> = {
  GK: "Kaleciler",
  DF: "Defans oyuncuları",
  MF: "Orta saha oyuncuları",
  FW: "Forvetler",
};

export const EVENT_LABEL: Record<string, string> = {
  goal: "Gol",
  penalty_goal: "Penaltı golü",
  own_goal: "Kendi kalesine",
  yellow: "Sarı kart",
  red: "Kırmızı kart",
};

export const STATUS_LABEL: Record<string, string> = {
  draft: "Taslak",
  published: "Yayında",
  finished: "Tamamlandı",
};

export function plural(n: number, word: string) {
  return `${n} ${word}`;
}
