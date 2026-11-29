// Pure standings computation, shared by server pages and the free tools.

export type ResultInput = {
  home: string | number;
  away: string | number;
  hs: number | null | undefined;
  as: number | null | undefined;
  order?: number | string; // for form ordering (date or index)
};

export type StandingRow<K = string | number> = {
  key: K;
  p: number;
  w: number;
  d: number;
  l: number;
  gf: number;
  ga: number;
  gd: number;
  pts: number;
  form: ("G" | "B" | "M")[]; // oldest → newest, last 5
};

export type PointRules = { win: number; draw: number; loss: number };

export function computeStandings<K extends string | number>(
  keys: K[],
  results: ResultInput[],
  rules: PointRules = { win: 3, draw: 1, loss: 0 },
  nameOf?: (k: K) => string,
): StandingRow<K>[] {
  const map = new Map<string, StandingRow<K>>();
  for (const k of keys) map.set(String(k), { key: k, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, gd: 0, pts: 0, form: [] });

  const sorted = [...results]
    .filter((r) => r.hs != null && r.as != null && r.hs !== undefined && r.as !== undefined)
    .sort((a, b) => String(a.order ?? "").localeCompare(String(b.order ?? ""), undefined, { numeric: true }));

  for (const r of sorted) {
    const h = map.get(String(r.home));
    const a = map.get(String(r.away));
    if (!h || !a) continue;
    const hs = r.hs as number;
    const as = r.as as number;
    h.p++; a.p++;
    h.gf += hs; h.ga += as; a.gf += as; a.ga += hs;
    if (hs > as) {
      h.w++; a.l++; h.pts += rules.win; a.pts += rules.loss; h.form.push("G"); a.form.push("M");
    } else if (hs < as) {
      a.w++; h.l++; a.pts += rules.win; h.pts += rules.loss; a.form.push("G"); h.form.push("M");
    } else {
      h.d++; a.d++; h.pts += rules.draw; a.pts += rules.draw; h.form.push("B"); a.form.push("B");
    }
  }

  const rows = [...map.values()].map((r) => ({ ...r, gd: r.gf - r.ga, form: r.form.slice(-5) }));
  rows.sort(
    (x, y) =>
      y.pts - x.pts ||
      y.gd - x.gd ||
      y.gf - x.gf ||
      (nameOf ? nameOf(x.key).localeCompare(nameOf(y.key), "tr") : 0),
  );
  return rows;
}
