import type { ReactNode } from 'react'
import { isAnswered, isCorrect } from '../lib/grading'
import type { Question, Response } from '../lib/types'
import type { FeedbackMode } from '../state/useQuiz'
import { Markdown } from './Markdown'

export interface QuestionProps {
  question: Question
  response: Response | undefined
  mode: FeedbackMode
  submitted: boolean
  onChange: (patch: Partial<Response>) => void
}

export function QuestionCard(props: QuestionProps & { position: number }) {
  const { question: q, response, submitted, position } = props
  // isCorrect is null until a choice is made / matching is complete / a self-check is marked.
  const correct = submitted || props.mode === 'instant' ? isCorrect(q, response) : null
  const status =
    correct === true
      ? 'correct'
      : correct === false
        ? 'incorrect'
        : submitted && !isAnswered(q, response)
          ? 'unanswered'
          : ''

  return (
    <article className={`card ${status}`} id={`q-${q.id}`}>
      <header className="card-head">
        <span className="card-num">Question {position}</span>
        <span className="card-meta">
          {q.label} · #{q.number} · {q.part.replace(/^Part (\d+):.*$/, 'Part $1')}
        </span>
      </header>
      <Markdown className="prompt">{q.prompt}</Markdown>
      {(q.kind === 'mc' || q.kind === 'tf') && <ChoiceQuestion {...props} />}
      {q.kind === 'matching' && <MatchingQuestion {...props} />}
      {q.kind === 'selfcheck' && <SelfCheckQuestion {...props} />}
    </article>
  )
}

function ChoiceQuestion({ question: q, response, mode, submitted, onChange }: QuestionProps) {
  const choice = response?.choice
  const answered = choice != null
  const feedback = submitted || (mode === 'instant' && answered)
  const locked = feedback
  const correct = choice === q.correctOption
  const reveal = submitted || correct || !!response?.revealed

  return (
    <>
      <div className={`options ${q.kind === 'tf' ? 'tf' : ''}`} role="radiogroup">
        {q.options!.map((o) => {
          const selected = choice === o.key
          const cls = [
            'option',
            selected && 'selected',
            feedback && selected && (correct ? 'is-correct' : 'is-wrong'),
            feedback && reveal && o.key === q.correctOption && 'is-answer',
          ]
            .filter(Boolean)
            .join(' ')
          return (
            <label key={o.key} className={cls}>
              <input
                type="radio"
                name={`q-${q.id}`}
                checked={selected}
                disabled={locked && !selected}
                onChange={() => !locked && onChange({ choice: o.key })}
              />
              {q.kind === 'mc' && <span className="option-key">{o.key}</span>}
              <span className="option-text">
                <Markdown>{o.text}</Markdown>
              </span>
            </label>
          )
        })}
      </div>
      {feedback && (
        <Feedback
          correct={answered ? correct : null}
          revealed={reveal}
          onReveal={() => onChange({ revealed: true })}
        >
          {reveal && (
            <>
              {!correct && (
                <p>
                  Correct answer:{' '}
                  <strong>
                    {q.kind === 'mc'
                      ? `${q.correctOption}. ${q.options!.find((o) => o.key === q.correctOption)?.text ?? ''}`
                      : q.correctOption}
                  </strong>
                </p>
              )}
              {q.explanation && <Markdown>{q.explanation}</Markdown>}
            </>
          )}
        </Feedback>
      )}
    </>
  )
}

function MatchingQuestion({ question: q, response, mode, submitted, onChange }: QuestionProps) {
  const { left, right } = q.matching!
  const pairs = response?.pairs ?? {}
  const complete = isAnswered(q, response)
  const feedback = submitted || (mode === 'instant' && complete)
  const correct = isCorrect(q, response)
  const reveal = submitted || correct === true || !!response?.revealed

  return (
    <>
      <ol className="match-choices" type="A">
        {right.map((o) => (
          <li key={o.key}>
            <span className="option-key">{o.key}</span>
            <Markdown>{o.text}</Markdown>
          </li>
        ))}
      </ol>
      <div className="match-rows">
        {left.map((o) => {
          const value = pairs[o.key] ?? ''
          const rowCorrect = value === q.correctPairs![o.key]
          return (
            <div
              key={o.key}
              className={`match-row ${feedback && value ? (rowCorrect ? 'is-correct' : 'is-wrong') : ''}`}
            >
              <span className="match-left">
                {o.key}. <Markdown>{o.text}</Markdown>
              </span>
              <select
                value={value}
                disabled={feedback}
                onChange={(e) => onChange({ pairs: { ...pairs, [o.key]: e.target.value } })}
                aria-label={`Match for ${o.text}`}
              >
                <option value="">Choose…</option>
                {right.map((r) => (
                  <option key={r.key} value={r.key}>
                    {r.key}
                  </option>
                ))}
              </select>
              {feedback && reveal && !rowCorrect && (
                <span className="match-answer">→ {q.correctPairs![o.key]}</span>
              )}
            </div>
          )
        })}
      </div>
      {feedback && (
        <Feedback correct={correct} revealed={reveal} onReveal={() => onChange({ revealed: true })}>
          {reveal && correct === false && <p>Correct matches are shown next to each row.</p>}
        </Feedback>
      )}
    </>
  )
}

function SelfCheckQuestion({ question: q, response, mode, submitted, onChange }: QuestionProps) {
  const shown = submitted || (mode === 'instant' && !!response?.revealed)
  const mark = response?.mark

  return (
    <>
      <textarea
        className="answer-input"
        rows={q.label === 'Case' ? 5 : 3}
        placeholder="Type your answer…"
        value={response?.text ?? ''}
        onChange={(e) => onChange({ text: e.target.value })}
      />
      {mode === 'instant' && !shown && (
        <button className="btn" onClick={() => onChange({ revealed: true })}>
          Show answer
        </button>
      )}
      {shown && (
        <div className={`feedback model ${mark === 'right' ? 'correct' : mark === 'wrong' ? 'incorrect' : ''}`}>
          <div className="feedback-title">Model answer</div>
          <Markdown>{q.answer}</Markdown>
          <div className="self-mark">
            <span>How did you do?</span>
            <button
              className={`btn small ${mark === 'right' ? 'on good' : ''}`}
              aria-pressed={mark === 'right'}
              onClick={() => onChange({ mark: 'right' })}
            >
              ✓ Got it
            </button>
            <button
              className={`btn small ${mark === 'wrong' ? 'on bad' : ''}`}
              aria-pressed={mark === 'wrong'}
              onClick={() => onChange({ mark: 'wrong' })}
            >
              ✗ Missed it
            </button>
          </div>
        </div>
      )}
    </>
  )
}

function Feedback({
  correct,
  revealed,
  onReveal,
  children,
}: {
  correct: boolean | null
  revealed: boolean
  onReveal: () => void
  children?: ReactNode
}) {
  const cls = correct === true ? 'correct' : correct === false ? 'incorrect' : 'unanswered'
  const title = correct === true ? '✓ Correct' : correct === false ? '✗ Incorrect' : 'Not answered'
  return (
    <div className={`feedback ${cls}`} aria-live="polite">
      <div className="feedback-title">
        {title}
        {!revealed && (
          <button className="btn small" onClick={onReveal}>
            Reveal answer
          </button>
        )}
      </div>
      {children}
    </div>
  )
}
