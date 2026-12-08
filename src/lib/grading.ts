import type { Question, Response } from './types'

export function isAnswered(q: Question, r: Response | undefined): boolean {
  if (!r) return false
  switch (q.kind) {
    case 'mc':
    case 'tf':
      return r.choice != null
    case 'matching':
      return q.matching!.left.every((o) => r.pairs?.[o.key])
    case 'selfcheck':
      return r.mark != null || !!r.text?.trim()
  }
}

/** true/false once gradeable; null when unanswered or a self-check not yet marked. */
export function isCorrect(q: Question, r: Response | undefined): boolean | null {
  if (!r) return null
  switch (q.kind) {
    case 'mc':
    case 'tf':
      return r.choice == null ? null : r.choice === q.correctOption
    case 'matching':
      if (!isAnswered(q, r)) return null
      return q.matching!.left.every((o) => r.pairs![o.key] === q.correctPairs![o.key])
    case 'selfcheck':
      return r.mark == null ? null : r.mark === 'right'
  }
}

export interface Score {
  total: number
  answered: number
  correct: number
  incorrect: number
  ungraded: number
}

export function score(questions: Question[], responses: Record<string, Response>): Score {
  const s: Score = { total: questions.length, answered: 0, correct: 0, incorrect: 0, ungraded: 0 }
  for (const q of questions) {
    const r = responses[q.id]
    if (isAnswered(q, r)) s.answered++
    const c = isCorrect(q, r)
    if (c === true) s.correct++
    else if (c === false) s.incorrect++
    else s.ungraded++
  }
  return s
}
