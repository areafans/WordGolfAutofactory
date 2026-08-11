/**
 * Golf-style scoring relative to par.
 *
 * `relativeToPar` is moves - par (negative is better). `scoreLabel` maps the
 * common golf terms; anything beyond double bogey is reported as "+N".
 */
export function relativeToPar(moves: number, par: number): number {
  return moves - par;
}

/** Golf notation for a relative-to-par delta: "E" at even, else "+N"/"-N". */
export function formatRelative(delta: number): string {
  if (delta === 0) return "E";
  return delta > 0 ? `+${delta}` : `${delta}`;
}

/** One completed hole of a course round. */
export interface HoleResult {
  /** 1-based hole number. */
  hole: number;
  strokes: number;
  par: number;
}

/** Running totals for a partially (or fully) played round. */
export function courseRunningTotal(results: HoleResult[]): {
  strokes: number;
  par: number;
  delta: number;
} {
  let strokes = 0;
  let par = 0;
  for (const r of results) {
    strokes += r.strokes;
    par += r.par;
  }
  return { strokes, par, delta: strokes - par };
}

export function scoreLabel(moves: number, par: number): string {
  const delta = relativeToPar(moves, par);
  switch (delta) {
    case -3:
      return "Albatross";
    case -2:
      return "Eagle";
    case -1:
      return "Birdie";
    case 0:
      return "Par";
    case 1:
      return "Bogey";
    case 2:
      return "Double Bogey";
    default:
      return delta < 0 ? `${delta}` : `+${delta}`;
  }
}
