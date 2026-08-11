import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import {
  buildDailyPools,
  buildWordGraph,
  parseWordList,
  makeDailyCourse,
  courseRunningTotal,
  formatRelative,
  neighbors,
  validateMove,
  scoreLabel,
  utcDateString,
  type HoleResult,
} from "../packages/engine/src/index.js";

const here = dirname(fileURLToPath(import.meta.url));
const dataDir = join(here, "..", "data");
const load = (f: string) => parseWordList(readFileSync(join(dataDir, f), "utf8"));

const graph = buildWordGraph(load("combined_wordlist.txt"));
// Same pools the web app uses, so the quoted course matches the screen.
const { startPool, targetPool } = buildDailyPools(
  load("shuffled_real_wordles.txt"),
  load("common_words.txt")
);
const today = utcDateString();
const genStart = Date.now();
const course = makeDailyCourse({
  dateUtc: today,
  startPool,
  targetPool,
  graph,
  steps: 6,
});
const genMs = Date.now() - genStart;

// BFS that returns an actual shortest path (to simulate a human solving it).
function shortestPath(start: string, target: string): string[] | null {
  if (start === target) return [start];
  const prev = new Map<string, string>();
  const visited = new Set([start]);
  let frontier = [start];
  while (frontier.length) {
    const next: string[] = [];
    for (const w of frontier) {
      for (const n of neighbors(w, graph)) {
        if (visited.has(n)) continue;
        visited.add(n);
        prev.set(n, w);
        if (n === target) {
          const path = [n];
          let cur = n;
          while (cur !== start) {
            cur = prev.get(cur)!;
            path.unshift(cur);
          }
          return path;
        }
        next.push(n);
      }
    }
    frontier = next;
  }
  return null;
}

console.log(`Course ${today} — ${course.holes.length} holes, par ${course.totalPar} (generated in ${genMs}ms)`);

const results: HoleResult[] = [];
for (const hole of course.holes) {
  const path = shortestPath(hole.start, hole.target);
  if (!path) throw new Error(`Hole ${hole.hole} is unsolvable — generator bug.`);

  // Walk the solution applying each move through validateMove, as a player would.
  let current = hole.start;
  for (let i = 1; i < path.length; i++) {
    const result = validateMove(current, path[i], graph);
    if (!result.ok) {
      throw new Error(
        `Hole ${hole.hole}: move ${current} -> ${path[i]} rejected: ${result.reason}`
      );
    }
    current = result.word;
  }
  if (current !== hole.target) throw new Error(`Hole ${hole.hole}: did not reach target.`);

  const strokes = path.length - 1;
  const par = hole.par ?? strokes;
  results.push({ hole: hole.hole, strokes, par });
  console.log(
    `  Hole ${hole.hole}: ${hole.start} -> ${hole.target} in ${strokes} (par ${par}) — ${scoreLabel(strokes, par)}`
  );
}

const totals = courseRunningTotal(results);
console.log(
  `Round: ${totals.strokes} strokes, par ${totals.par} -> ${formatRelative(totals.delta)}`
);
console.log(`Card: ${results.map((r) => formatRelative(r.strokes - r.par)).join(" ")}`);
console.log("COURSE OK");
