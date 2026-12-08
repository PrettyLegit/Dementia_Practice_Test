import type { Option, PracticeTest, Question, QuestionKind } from './types'

/**
 * Parses a practice test written in markdown. See CLAUDE.md for the format:
 * `# Title`, `## Part N: ...` sections with `**N. (Type)** prompt` questions,
 * then `# Answer Key` with `### Part N` sections of `N. answer` entries.
 */
export function parseTest(id: string, markdown: string): PracticeTest {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n')
  const keyIndex = lines.findIndex((l) => /^#\s+Answer Key\s*$/i.test(l))
  const questionLines = keyIndex === -1 ? lines : lines.slice(0, keyIndex)
  const answerLines = keyIndex === -1 ? [] : lines.slice(keyIndex + 1)

  const titleLine = lines.find((l) => /^#\s+/.test(l))
  const title = titleLine ? titleLine.replace(/^#\s+/, '').trim() : id

  const answers = parseAnswers(answerLines)
  const questions = parseQuestions(questionLines).map((raw) =>
    buildQuestion(raw, answers.get(raw.number) ?? ''),
  )

  return { id, title, questions }
}

interface RawQuestion {
  number: number
  part: string
  header: string
  firstLine: string
  body: string[]
}

const QUESTION_START = /^\*\*(\d+)\.\s+(.*?)\*\*\s*(.*)$/

function parseQuestions(lines: string[]): RawQuestion[] {
  const out: RawQuestion[] = []
  let part = ''
  let current: RawQuestion | null = null

  for (const line of lines) {
    if (/^##\s+/.test(line)) {
      part = line.replace(/^##\s+/, '').trim()
      current = null
      continue
    }
    if (/^---+\s*$/.test(line) || /^#\s+/.test(line)) {
      current = null
      continue
    }
    const m = QUESTION_START.exec(line)
    if (m) {
      current = { number: Number(m[1]), part, header: m[2].trim(), firstLine: m[3], body: [] }
      out.push(current)
      continue
    }
    current?.body.push(line)
  }
  return out
}

function parseAnswers(lines: string[]): Map<number, string> {
  const out = new Map<number, string[]>()
  let current: string[] | null = null

  for (const line of lines) {
    if (/^#{1,6}\s+/.test(line) || /^---+\s*$/.test(line)) {
      current = null
      continue
    }
    const m = /^(\d+)\.\s*(.*)$/.exec(line)
    if (m) {
      current = [m[2]]
      out.set(Number(m[1]), current)
      continue
    }
    current?.push(line)
  }

  const result = new Map<number, string>()
  for (const [n, parts] of out) result.set(n, parts.join('\n').trim())
  return result
}

function buildQuestion(raw: RawQuestion, answer: string): Question {
  const tagMatch = /^\((.+)\)$/.exec(raw.header)
  const label = tagMatch ? tagMatch[1].trim() : raw.header.startsWith('Case') ? 'Case' : 'Question'
  // A case study's header ("Case: JD, mild dementia.") is part of its prompt.
  const lead = tagMatch ? raw.firstLine : `**${raw.header}** ${raw.firstLine}`
  const tag = label.toLowerCase()

  const base = {
    id: String(raw.number),
    number: raw.number,
    part: raw.part,
    label,
    answer,
  }

  if (tag === 'mc') {
    const options: Option[] = []
    const rest: string[] = []
    for (const line of raw.body) {
      const m = /^-\s+([A-Z])\.\s+(.*)$/.exec(line)
      if (m) options.push({ key: m[1], text: m[2].trim() })
      else rest.push(line)
    }
    const key = /^\*\*([A-Z])\.?\*\*/.exec(answer)
    if (options.length && key) {
      return {
        ...base,
        kind: 'mc',
        prompt: joinPrompt(lead, rest),
        options,
        correctOption: key[1],
        explanation: stripKey(answer),
      }
    }
  }

  if (tag === 't/f') {
    const key = /^\*\*(True|False)\.?\*\*/i.exec(answer)
    if (key) {
      const value = key[1][0].toUpperCase() + key[1].slice(1).toLowerCase()
      return {
        ...base,
        kind: 'tf',
        prompt: joinPrompt(lead, raw.body),
        options: [
          { key: 'True', text: 'True' },
          { key: 'False', text: 'False' },
        ],
        correctOption: value,
        explanation: stripKey(answer),
      }
    }
  }

  if (tag === 'matching') {
    const pairs = parsePairs(answer)
    const left: Option[] = []
    const right: Option[] = []
    const rest: string[] = []
    for (const line of raw.body) {
      if (!line.trim().startsWith('|')) {
        rest.push(line)
        continue
      }
      for (const cell of line.split('|').map((c) => c.trim())) {
        const l = /^(\d+)\.\s+(.*)$/.exec(cell)
        const r = /^([A-Z])\.\s+(.*)$/.exec(cell)
        if (l) left.push({ key: l[1], text: l[2] })
        else if (r) right.push({ key: r[1], text: r[2] })
      }
    }
    if (
      pairs &&
      left.length &&
      right.length &&
      left.every((o) => pairs[o.key] && right.some((r) => r.key === pairs[o.key]))
    ) {
      right.sort((a, b) => a.key.localeCompare(b.key))
      return {
        ...base,
        kind: 'matching',
        prompt: joinPrompt(lead, rest),
        matching: { left, right },
        correctPairs: pairs,
        explanation: '',
      }
    }
  }

  // Everything else (short answer, fill in the blank, case studies, free-text
  // matching) is self-checked against the model answer.
  const kind: QuestionKind = 'selfcheck'
  return { ...base, kind, prompt: joinPrompt(lead, raw.body), explanation: '' }
}

function parsePairs(answer: string): Record<string, string> | null {
  if (!/^\d+-[A-Z](\s*,\s*\d+-[A-Z])*\s*$/.test(answer)) return null
  const pairs: Record<string, string> = {}
  for (const p of answer.split(',')) {
    const [l, r] = p.trim().split('-')
    pairs[l] = r
  }
  return pairs
}

function stripKey(answer: string): string {
  return answer.replace(/^\*\*[^*]+\*\*\s*/, '').trim()
}

function joinPrompt(lead: string, body: string[]): string {
  return [lead, ...body].join('\n').trim()
}
