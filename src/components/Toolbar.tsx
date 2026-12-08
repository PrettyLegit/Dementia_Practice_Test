import type { PracticeTest } from '../lib/types'
import type { Quiz } from '../state/useQuiz'

export function Toolbar({ tests, quiz }: { tests: PracticeTest[]; quiz: Quiz }) {
  return (
    <div className="toolbar">
      <label className="field">
        <span className="field-label">Test</span>
        <select value={quiz.testId} onChange={(e) => quiz.selectTest(e.target.value)}>
          {tests.map((t) => (
            <option key={t.id} value={t.id}>
              {t.title} ({t.questions.length})
            </option>
          ))}
        </select>
      </label>

      <div className="field">
        <span className="field-label">Feedback</span>
        <div className="segmented" role="radiogroup" aria-label="Feedback mode">
          <button
            role="radio"
            aria-checked={quiz.mode === 'instant'}
            className={quiz.mode === 'instant' ? 'on' : ''}
            onClick={() => quiz.setMode('instant')}
          >
            Instant
          </button>
          <button
            role="radio"
            aria-checked={quiz.mode === 'end'}
            className={quiz.mode === 'end' ? 'on' : ''}
            onClick={() => quiz.setMode('end')}
          >
            End of test
          </button>
        </div>
      </div>

      <label className="field switch">
        <input
          type="checkbox"
          checked={quiz.shuffle}
          onChange={(e) => quiz.setShuffle(e.target.checked)}
        />
        <span className="switch-track" aria-hidden />
        <span>Shuffle</span>
      </label>

      <button
        className="btn ghost"
        onClick={() => {
          if (window.confirm('Clear all answers and start this test over?')) quiz.restart()
        }}
      >
        Restart
      </button>
    </div>
  )
}
