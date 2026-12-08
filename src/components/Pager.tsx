import type { Quiz } from '../state/useQuiz'

export function Pager({ quiz, unanswered }: { quiz: Quiz; unanswered: number }) {
  const { page, pageCount, submitted } = quiz
  const last = page === pageCount - 1

  const submit = () => {
    const msg =
      unanswered > 0
        ? `You have ${unanswered} unanswered question${unanswered === 1 ? '' : 's'}. Finish anyway?`
        : 'Finish the test and see your results?'
    if (window.confirm(msg)) quiz.submit()
  }

  return (
    <nav className="pager" aria-label="Pages">
      <button className="btn" disabled={page === 0} onClick={() => quiz.setPage(page - 1)}>
        ← Previous
      </button>
      <span className="pager-info">
        Page {page + 1} of {pageCount}
      </span>
      {last ? (
        !submitted && (
          <button className="btn primary" onClick={submit}>
            Finish test
          </button>
        )
      ) : (
        <button className="btn primary" onClick={() => quiz.setPage(page + 1)}>
          Next page →
        </button>
      )}
    </nav>
  )
}
