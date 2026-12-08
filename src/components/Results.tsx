import { score } from '../lib/grading'
import type { Question, Response } from '../lib/types'

export function Results({
  questions,
  responses,
  onRetake,
}: {
  questions: Question[]
  responses: Record<string, Response>
  onRetake: () => void
}) {
  const total = score(questions, responses)
  const pct = Math.round((total.correct / total.total) * 100)
  const unmarked = questions.filter(
    (q) => q.kind === 'selfcheck' && responses[q.id]?.mark == null,
  ).length

  const parts = [...new Set(questions.map((q) => q.part))]
    .sort((a, b) => partNumber(a) - partNumber(b))
    .map((part) => ({ part, ...score(questions.filter((q) => q.part === part), responses) }))

  return (
    <section className="results" aria-labelledby="results-title">
      <div className="results-head">
        <div>
          <h2 id="results-title">Results</h2>
          <p className="results-score">
            <strong>{total.correct}</strong> / {total.total} correct ({pct}%)
          </p>
          <p className="muted">
            {total.incorrect} incorrect · {total.total - total.answered} unanswered
            {unmarked > 0 && (
              <>
                {' '}
                · <strong>{unmarked}</strong> free-response question{unmarked === 1 ? '' : 's'} still
                need you to mark them. Scroll through the questions and click Got it / Missed it.
              </>
            )}
          </p>
        </div>
        <button className="btn primary" onClick={onRetake}>
          Retake test
        </button>
      </div>
      <table className="parts">
        <thead>
          <tr>
            <th>Section</th>
            <th>Correct</th>
          </tr>
        </thead>
        <tbody>
          {parts.map((p) => (
            <tr key={p.part}>
              <td>{p.part}</td>
              <td>
                {p.correct} / {p.total}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

function partNumber(part: string) {
  const m = /Part (\d+)/.exec(part)
  return m ? Number(m[1]) : Infinity
}
