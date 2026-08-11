import {
  courseRunningTotal,
  formatRelative,
  scoreLabel,
  type Course,
  type HoleResult,
} from "@word-golf/engine";

/**
 * Presentational pieces for course mode. All state lives in App; these render
 * the golf scorecard and the hole / round summary panels.
 */

export function Scorecard({
  course,
  results,
  currentHole,
}: {
  course: Course;
  results: HoleResult[];
  /** 1-based hole being played, or null when the round is over. */
  currentHole: number | null;
}) {
  const byHole = new Map(results.map((r) => [r.hole, r]));
  const totals = courseRunningTotal(results);
  const played = results.length;
  return (
    <section className="scorecard" aria-label="Scorecard">
      <table>
        <thead>
          <tr>
            <th scope="row">Hole</th>
            {course.holes.map((h) => (
              <th
                key={h.hole}
                scope="col"
                className={h.hole === currentHole ? "scorecard-current" : ""}
              >
                {h.hole}
              </th>
            ))}
            <th scope="col">Out</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Par</th>
            {course.holes.map((h) => (
              <td key={h.hole}>{h.par ?? "—"}</td>
            ))}
            <td>{course.totalPar}</td>
          </tr>
          <tr>
            <th scope="row">Strokes</th>
            {course.holes.map((h) => {
              const r = byHole.get(h.hole);
              const tone = r
                ? r.strokes < r.par
                  ? " under"
                  : r.strokes === r.par
                    ? " even"
                    : " over"
                : "";
              const current = h.hole === currentHole ? " scorecard-current" : "";
              return (
                <td key={h.hole} className={`${tone}${current}`.trim()}>
                  {r ? r.strokes : "—"}
                </td>
              );
            })}
            <td>{played > 0 ? totals.strokes : "—"}</td>
          </tr>
        </tbody>
      </table>
      {played > 0 && (
        <p className="scorecard-total" role="status">
          {formatRelative(totals.delta)} thru {played}
        </p>
      )}
    </section>
  );
}

export function HoleSummaryPanel({
  result,
  onNext,
}: {
  result: HoleResult;
  onNext: () => void;
}) {
  return (
    <section className="win">
      <h2>
        {scoreLabel(result.strokes, result.par)} — hole {result.hole} in{" "}
        {result.strokes} (par {result.par})
      </h2>
      <div className="win-actions">
        <button type="button" onClick={onNext}>
          Next hole
        </button>
      </div>
    </section>
  );
}

export function RoundSummaryPanel({
  results,
  onShare,
  onPlayAgain,
  onBackToDaily,
}: {
  results: HoleResult[];
  onShare: () => void;
  onPlayAgain: () => void;
  onBackToDaily: () => void;
}) {
  const totals = courseRunningTotal(results);
  return (
    <section className="win">
      <h2>
        Round complete — {totals.strokes} strokes (par {totals.par}){" "}
        {formatRelative(totals.delta)}
      </h2>
      <div className="win-actions">
        <button type="button" onClick={onShare}>
          Copy scorecard
        </button>
        <button type="button" onClick={onPlayAgain}>
          Play the course again
        </button>
        <button type="button" className="link" onClick={onBackToDaily}>
          Back to today's daily
        </button>
      </div>
    </section>
  );
}
