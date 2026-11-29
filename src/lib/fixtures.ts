// Pure fixture generation. Shared by the server (tournament creation) and the free tools.

export type Pair<T> = [T, T];

/** Circle-method round robin. Returns rounds of [home, away] pairs; byes are dropped. */
export function roundRobin<T>(teams: T[], legs = 1): Pair<T>[][] {
  const list: (T | null)[] = [...teams];
  if (list.length < 2) return [];
  if (list.length % 2 === 1) list.push(null);
  const n = list.length;
  const rounds: Pair<T>[][] = [];
  const arr = [...list];
  for (let r = 0; r < n - 1; r++) {
    const round: Pair<T>[] = [];
    for (let i = 0; i < n / 2; i++) {
      const a = arr[i];
      const b = arr[n - 1 - i];
      if (a === null || b === null) continue;
      // Alternate home advantage so nobody plays at home every week.
      const swap = i === 0 ? r % 2 === 1 : (r + i) % 2 === 1;
      round.push(swap ? [b, a] : [a, b]);
    }
    rounds.push(round);
    // rotate all but the first element
    const last = arr.pop()!;
    arr.splice(1, 0, last);
  }
  if (legs === 2) {
    const second = rounds.map((round) => round.map(([h, a]) => [a, h] as Pair<T>));
    return [...rounds, ...second];
  }
  return rounds;
}

export function nextPow2(n: number) {
  let p = 1;
  while (p < n) p *= 2;
  return Math.max(2, p);
}

/** Standard bracket seed order, e.g. 8 → [1,8,4,5,2,7,3,6]. Top seeds meet as late as possible. */
export function bracketOrder(size: number): number[] {
  let order = [1, 2];
  while (order.length < size) {
    const s = order.length * 2 + 1;
    order = order.flatMap((x) => [x, s - x]);
  }
  return order;
}

/**
 * First-round pairs for a knockout bracket. Seeds are positional (index 0 = seed 1).
 * Missing seeds become byes (null).
 */
export function knockoutFirstRound<T>(seeded: T[]): { size: number; pairs: Pair<T | null>[] } {
  const size = nextPow2(seeded.length);
  const order = bracketOrder(size);
  const pairs: Pair<T | null>[] = [];
  for (let i = 0; i < size; i += 2) {
    pairs.push([seeded[order[i] - 1] ?? null, seeded[order[i + 1] - 1] ?? null]);
  }
  return { size, pairs };
}

/** Snake distribution into groups: A B C C B A ... */
export function distributeGroups<T>(teams: T[], groupCount: number): T[][] {
  const groups: T[][] = Array.from({ length: groupCount }, () => []);
  teams.forEach((t, i) => {
    const lap = Math.floor(i / groupCount);
    const pos = i % groupCount;
    groups[lap % 2 === 0 ? pos : groupCount - 1 - pos].push(t);
  });
  return groups;
}

export const GROUP_LETTERS = "ABCDEFGHIJKLMNOP".split("");

export function shuffle<T>(arr: T[], rand: () => number = Math.random): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
