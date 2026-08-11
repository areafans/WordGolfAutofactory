import { test } from "node:test";
import assert from "node:assert/strict";
import {
  makeDailyCourse,
  courseHoleSeed,
  courseMinPar,
  COURSE_HOLES,
} from "../src/course.js";
import { makeDailyPuzzle } from "../src/daily.js";
import { courseRunningTotal, formatRelative } from "../src/score.js";
import { loadList, realGraph } from "./helpers.js";

const graph = realGraph();
const answers = loadList("shuffled_real_wordles.txt");
const common = loadList("common_words.txt");

function courseFor(dateUtc: string) {
  return makeDailyCourse({
    dateUtc,
    startPool: answers,
    targetPool: common,
    graph,
    steps: 6,
  });
}

test("course is deterministic for a given date", () => {
  assert.deepEqual(courseFor("2026-08-11"), courseFor("2026-08-11"));
});

test("different dates yield different courses", () => {
  assert.notDeepEqual(courseFor("2026-08-11"), courseFor("2026-08-12"));
});

test("every hole is solvable, in-pool, and numbered 1-9", () => {
  const commonSet = new Set(common);
  for (let day = 1; day <= 10; day++) {
    const date = `2026-09-${String(day).padStart(2, "0")}`;
    const course = courseFor(date);
    assert.equal(course.holes.length, COURSE_HOLES);
    assert.equal(course.seed, date);
    let parSum = 0;
    course.holes.forEach((h, i) => {
      assert.equal(h.hole, i + 1);
      assert.notEqual(h.start, h.target, `start==target on ${date} hole ${h.hole}`);
      assert.ok(
        typeof h.par === "number" && h.par >= 1,
        `unsolvable hole on ${date}: ${h.start} -> ${h.target}`
      );
      assert.ok(
        commonSet.has(h.target),
        `target "${h.target}" not in common pool on ${date} hole ${h.hole}`
      );
      parSum += h.par ?? 0;
    });
    assert.equal(course.totalPar, parSum);
  }
});

test("courseMinPar ramps 3/3/3 4/4/4 5/5/5", () => {
  const ramp = Array.from({ length: 9 }, (_, i) => courseMinPar(i + 1));
  assert.deepEqual(ramp, [3, 3, 3, 4, 4, 4, 5, 5, 5]);
});

test("late holes trend harder than early holes (soft, averaged over dates)", () => {
  // The ramp is best-effort (the generator keeps the hardest found when minPar
  // isn't reached), so assert on the average across dates, not per-date.
  let early = 0;
  let late = 0;
  for (let day = 1; day <= 20; day++) {
    const course = courseFor(`2026-10-${String(day).padStart(2, "0")}`);
    for (const h of course.holes) {
      if (h.hole <= 3) early += h.par ?? 0;
      if (h.hole >= 7) late += h.par ?? 0;
    }
  }
  assert.ok(
    late >= early,
    `holes 7-9 (total par ${late}) should average >= holes 1-3 (total par ${early})`
  );
});

test("holes within a course do not repeat pairs or start words", () => {
  for (let day = 1; day <= 20; day++) {
    const course = courseFor(`2026-11-${String(day).padStart(2, "0")}`);
    const pairs = new Set(course.holes.map((h) => `${h.start}>${h.target}`));
    const starts = new Set(course.holes.map((h) => h.start));
    assert.equal(pairs.size, COURSE_HOLES);
    assert.equal(starts.size, COURSE_HOLES);
  }
});

test("holes derive from independent per-hole seeds", () => {
  // Locks the seed contract: hole N equals a direct makeDailyPuzzle call with
  // the canonical hole seed unless dedupe re-rolled it (re-rolls use salts,
  // so a match against one of the salted seeds is still contract-conformant).
  const date = "2026-08-11";
  const course = courseFor(date);
  for (const h of course.holes) {
    const candidates = [0, 1, 2, 3].map((salt) =>
      makeDailyPuzzle({
        dateUtc: courseHoleSeed(date, h.hole, salt),
        startPool: answers,
        targetPool: common,
        graph,
        steps: 6,
        minPar: courseMinPar(h.hole),
      })
    );
    assert.ok(
      candidates.some(
        (p) => p.start === h.start && p.target === h.target && p.par === h.par
      ),
      `hole ${h.hole} does not match any salted seed`
    );
  }
});

test("courseRunningTotal sums strokes and par", () => {
  const totals = courseRunningTotal([
    { hole: 1, strokes: 3, par: 3 },
    { hole: 2, strokes: 5, par: 4 },
    { hole: 3, strokes: 2, par: 3 },
  ]);
  assert.deepEqual(totals, { strokes: 10, par: 10, delta: 0 });
  assert.deepEqual(courseRunningTotal([]), { strokes: 0, par: 0, delta: 0 });
});

test("formatRelative uses golf notation", () => {
  assert.equal(formatRelative(0), "E");
  assert.equal(formatRelative(2), "+2");
  assert.equal(formatRelative(-1), "-1");
});
