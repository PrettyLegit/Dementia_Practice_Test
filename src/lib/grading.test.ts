import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { QuestionCard } from '../components/QuestionCard'
import { isAnswered, isCorrect, score } from './grading'
import { parseTest } from './parseTest'
import type { Response } from './types'

const test = parseTest(
  'dementia',
  readFileSync(join(import.meta.dirname, '../../tests/Dementia_Practice_Test.md'), 'utf8'),
)
const q = (n: number) => test.questions.find((x) => x.number === n)!

describe('grading', () => {
  it('grades multiple choice and true/false', () => {
    expect(isCorrect(q(1), { choice: 'C' })).toBe(true)
    expect(isCorrect(q(1), { choice: 'A' })).toBe(false)
    expect(isCorrect(q(1), {})).toBeNull()
    expect(isCorrect(q(6), { choice: 'False' })).toBe(true)
  })

  it('grades matching only once every row is filled', () => {
    expect(isAnswered(q(15), { pairs: { 1: 'B', 2: 'C' } })).toBe(false)
    expect(isCorrect(q(15), { pairs: { 1: 'B', 2: 'C' } })).toBeNull()
    expect(isCorrect(q(15), { pairs: { 1: 'B', 2: 'C', 3: 'A' } })).toBe(true)
    expect(isCorrect(q(15), { pairs: { 1: 'C', 2: 'B', 3: 'A' } })).toBe(false)
  })

  it('uses the self-mark for free-response questions', () => {
    expect(isAnswered(q(3), { text: 'slowing' })).toBe(true)
    expect(isCorrect(q(3), { text: 'slowing' })).toBeNull()
    expect(isCorrect(q(3), { mark: 'right' })).toBe(true)
    expect(isCorrect(q(3), { mark: 'wrong' })).toBe(false)
  })

  it('scores a set of responses', () => {
    const responses: Record<string, Response> = {
      1: { choice: 'C' },
      2: { choice: 'A' },
      3: { text: 'x' },
      4: { mark: 'right' },
    }
    expect(score(test.questions, responses)).toEqual({
      total: 159,
      answered: 4,
      correct: 2,
      incorrect: 1,
      ungraded: 156,
    })
  })
})

describe('QuestionCard renders every question', () => {
  const states: Array<[string, Response | undefined]> = [
    ['empty', undefined],
    ['answered', { choice: 'A', pairs: { 1: 'A', 2: 'A', 3: 'A' }, text: 'x', revealed: true, mark: 'wrong' }],
  ]
  for (const mode of ['instant', 'end'] as const) {
    for (const submitted of [false, true]) {
      for (const [name, response] of states) {
        it(`${mode} mode, submitted=${submitted}, ${name}`, () => {
          for (const question of test.questions) {
            const html = renderToStaticMarkup(
              createElement(QuestionCard, {
                question,
                response,
                mode,
                submitted,
                position: 1,
                onChange: () => {},
              }),
            )
            expect(html).toContain('Question 1')
          }
        })
      }
    }
  }
})
