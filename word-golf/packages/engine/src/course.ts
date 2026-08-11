import { makeDailyPuzzle } from "./daily.js";
import type { Puzzle, WordGraph } from "./types.js";

/** Holes per round. A "course" is this many puzzles played back-to-back. */
export const COURSE_HOLES = 9;

export interface CourseHole extends Puzzle {
  /** 1-based hole number. */
  hole: number;
}

export interface Course {
  /** The seed the course was derived from (a UTC date for the daily course). */
  seed: string;
  holes: CourseHole[];
  /** Sum of hole pars. */
  totalPar: number;
}

export interface CourseOptions {
  /** Seed string, typically a UTC date (see `utcDateString`). */
  dateUtc: string;
  /** Pool to draw each hole's start word from. */
  startPool: string[];
  /** If provided, every hole's target must come from this pool. */
  targetPool?: string[];
  graph: WordGraph;
  /** Target walk length per hole. Defaults to 6, matching the daily puzzle. */
  steps?: number;
  holeCount?: number;
}

/**
 * Deterministic per-hole seed. Each hole hashes to an independent RNG stream,
 * so regenerating (or tweaking) one hole never reshuffles the others. `salt`
 * is used to re-roll a hole that collides with an earlier one.
 */
export function courseHoleSeed(seed: string, hole: number, salt = 0): string {
  return salt === 0 ? `${seed}#hole-${hole}` : `${seed}#hole-${hole}-r${salt}`;
}

/**
 * Difficulty ramp across the round: holes 1-3 prefer par 3, holes 4-6 par 4,
 * holes 7-9 par 5. Best-effort — the generator falls back to the hardest
 * puzzle found when the preferred minimum isn't reachable.
 */
export function courseMinPar(hole: number): number {
  return 3 + Math.floor((hole - 1) / 3);
}

/**
 * Generate a deterministic course: `holeCount` puzzles from one seed, each via
 * {@link makeDailyPuzzle} so every hole keeps its guarantees (solvable path,
 * finite par, in-pool target). Duplicate holes (same start->target pair, or a
 * reused start word) are re-rolled with salted seeds, still deterministically.
 */
export function makeDailyCourse(options: CourseOptions): Course {
  const {
    dateUtc,
    startPool,
    targetPool,
    graph,
    steps = 6,
    holeCount = COURSE_HOLES,
  } = options;

  const usedPairs = new Set<string>();
  const usedStarts = new Set<string>();
  const holes: CourseHole[] = [];

  for (let hole = 1; hole <= holeCount; hole++) {
    const minPar = courseMinPar(hole);
    let puzzle: Puzzle | null = null;
    // Salt 0 is the canonical seed; salts 1-3 re-roll collisions. If every
    // salt collides we keep the last result rather than fail the round.
    for (let salt = 0; salt <= 3; salt++) {
      puzzle = makeDailyPuzzle({
        dateUtc: courseHoleSeed(dateUtc, hole, salt),
        startPool,
        targetPool,
        graph,
        steps,
        minPar,
      });
      const pair = `${puzzle.start}>${puzzle.target}`;
      if (!usedPairs.has(pair) && !usedStarts.has(puzzle.start)) break;
    }
    const chosen = puzzle!;
    usedPairs.add(`${chosen.start}>${chosen.target}`);
    usedStarts.add(chosen.start);
    holes.push({ ...chosen, hole });
  }

  const totalPar = holes.reduce((sum, h) => sum + (h.par ?? 0), 0);
  return { seed: dateUtc, holes, totalPar };
}
