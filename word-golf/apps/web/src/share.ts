import {
  courseRunningTotal,
  formatRelative,
  relativeToPar,
  type HoleResult,
} from "@word-golf/engine";

/** Days since launch epoch → spoiler-free daily puzzle number for share text. */
export const SHARE_EPOCH = "2024-06-18";

export function dailyPuzzleNumber(dateUtc: string): number {
  const epochMs = Date.parse(`${SHARE_EPOCH}T00:00:00Z`);
  const dayMs = Date.parse(`${dateUtc}T00:00:00Z`);
  return Math.floor((dayMs - epochMs) / 86_400_000) + 1;
}

/** Spoiler-free share line (plan.md §2.4): no words from the board revealed. */
export function formatDailyShareText(
  dateUtc: string,
  moves: number,
  par: number
): string {
  const n = dailyPuzzleNumber(dateUtc);
  const score = formatRelative(relativeToPar(moves, par));
  return `Word Golf #${n} — solved in ${moves} (par ${par}) 🏌️ ${score}`;
}

/**
 * Spoiler-free scorecard for a course round: totals plus one relative-to-par
 * token per hole, no words revealed.
 */
export function formatCourseShareText(
  dateUtc: string,
  results: HoleResult[]
): string {
  const n = dailyPuzzleNumber(dateUtc);
  const totals = courseRunningTotal(results);
  const holes = results
    .map((r) => formatRelative(r.strokes - r.par))
    .join(" ");
  return (
    `Word Golf Course #${n} — ${results.length} holes in ${totals.strokes} ` +
    `(par ${totals.par}) 🏌️ ${formatRelative(totals.delta)}\n⛳ ${holes}`
  );
}
