import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseTest } from './parseTest'

const testsDir = join(import.meta.dirname, '../../tests')
const dementia = parseTest(
  'Dementia_Practice_Test',
  readFileSync(join(testsDir, 'Dementia_Practice_Test.md'), 'utf8'),
)
const byNumber = (n: number) => dementia.questions.find((q) => q.number === n)!

describe('parseTest: Dementia practice test', () => {
  it('reads the title and all 159 questions in order', () => {
    expect(dementia.title).toBe('Dementia: Practice Test')
    expect(dementia.questions).toHaveLength(159)
    expect(dementia.questions.map((q) => q.number)).toEqual(
      Array.from({ length: 159 }, (_, i) => i + 1),
    )
  })

  it('gives every question an answer and a part', () => {
    for (const q of dementia.questions) {
      expect(q.answer, `answer for #${q.number}`).not.toBe('')
      expect(q.part, `part for #${q.number}`).toMatch(/^Part \d+:/)
    }
  })

  it('classifies question kinds', () => {
    const count = (k: string) => dementia.questions.filter((q) => q.kind === k).length
    expect(count('mc')).toBe(22)
    expect(count('tf')).toBe(5)
    expect(count('matching')).toBe(6)
    expect(count('selfcheck')).toBe(159 - 22 - 5 - 6)
  })

  it('parses multiple choice', () => {
    const q = byNumber(1)
    expect(q.kind).toBe('mc')
    expect(q.options?.map((o) => o.key)).toEqual(['A', 'B', 'C', 'D'])
    expect(q.correctOption).toBe('C')
    expect(q.prompt).toContain('**declines**')
    expect(q.prompt).not.toContain('- A.')
  })

  it('parses true/false with explanation', () => {
    const q = byNumber(6)
    expect(q.kind).toBe('tf')
    expect(q.correctOption).toBe('False')
    expect(q.explanation).toMatch(/^Not everyone/)
  })

  it('parses structured matching', () => {
    const q = byNumber(15)
    expect(q.kind).toBe('matching')
    expect(q.matching?.left.map((o) => o.text)).toEqual([
      'Mild dementia',
      'Moderate dementia',
      'Severe dementia',
    ])
    expect(q.matching?.right.map((o) => o.key)).toEqual(['A', 'B', 'C'])
    expect(q.correctPairs).toEqual({ 1: 'B', 2: 'C', 3: 'A' })
    expect(q.prompt).not.toContain('|')
  })

  it('falls back to self-check for free-text matching', () => {
    for (const n of [23, 51, 152]) expect(byNumber(n).kind).toBe('selfcheck')
    expect(byNumber(23).prompt).toContain('| 1/2 |')
  })

  it('keeps multi-line answers such as tables', () => {
    expect(byNumber(31).answer).toContain('| Orientation | Time |')
  })

  it('parses case studies with their header and sub-questions', () => {
    const q = byNumber(154)
    expect(q.label).toBe('Case')
    expect(q.kind).toBe('selfcheck')
    expect(q.prompt).toMatch(/^\*\*Case: JD, mild dementia\.\*\*/)
    expect(q.prompt).toContain('- b) Which assessments would you choose?')
    expect(byNumber(159).part).toBe('Part 10: Case Studies')
  })
})

describe('parseTest: RHD practice test', () => {
  const rhd = parseTest('RHD_Practice_Test', readFileSync(join(testsDir, 'RHD_Practice_Test.md'), 'utf8'))
  const count = (k: string) => rhd.questions.filter((q) => q.kind === k).length

  it('reads all 116 questions with the expected kinds', () => {
    expect(rhd.title).toBe('Right Hemisphere Disorder (RHD): Practice Test')
    expect(rhd.questions.map((q) => q.number)).toEqual(Array.from({ length: 116 }, (_, i) => i + 1))
    expect(count('mc')).toBe(34)
    expect(count('tf')).toBe(11)
    expect(count('matching')).toBe(7)
  })

  it('parses answers with explanations and case studies', () => {
    const q = (n: number) => rhd.questions.find((x) => x.number === n)!
    expect(q(33).correctOption).toBe('B')
    expect(q(33).explanation).toMatch(/^Allocentric/)
    expect(q(64).correctOption).toBe('True')
    expect(q(6).correctPairs).toEqual({ 1: 'B', 2: 'C', 3: 'D', 4: 'A' })
    expect(q(113).label).toBe('Case')
    expect(q(116).part).toBe('Part 9: Case Studies')
  })
})

describe('parseTest: every test file', () => {
  for (const file of readdirSync(testsDir).filter((f) => f.endsWith('.md'))) {
    it(`${file} has questions, each with an answer`, () => {
      const t = parseTest(file, readFileSync(join(testsDir, file), 'utf8'))
      expect(t.questions.length).toBeGreaterThan(0)
      for (const q of t.questions) {
        expect(q.answer, `answer for #${q.number}`).not.toBe('')
        if (q.kind === 'mc')
          expect(q.options!.map((o) => o.key), `key for #${q.number}`).toContain(q.correctOption)
      }
    })
  }
})
