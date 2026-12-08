export type QuestionKind = 'mc' | 'tf' | 'matching' | 'selfcheck'

export interface Option {
  key: string
  text: string
}

export interface Question {
  /** Stable id within a test (the source question number). */
  id: string
  number: number
  /** Part heading the question belongs to, e.g. "Part 2: Alzheimer's Disease (AD)". */
  part: string
  kind: QuestionKind
  /** Type tag from the source, e.g. "MC", "Short answer", "Case". */
  label: string
  /** Question text (markdown). For MC/matching, options/table rows are removed. */
  prompt: string
  options?: Option[]
  matching?: { left: Option[]; right: Option[] }
  /** Correct option key for MC ("A"–"D") and T/F ("True"/"False"). */
  correctOption?: string
  /** Correct pairs for matching: left key -> right key. */
  correctPairs?: Record<string, string>
  /** Full answer-key entry (markdown). */
  answer: string
  /** Answer-key text after the bolded key, if any (e.g. T/F explanation). */
  explanation: string
}

export interface PracticeTest {
  id: string
  title: string
  questions: Question[]
}

/** A user's response to one question. Fields used depend on the question kind. */
export interface Response {
  /** MC / T/F selected option key. */
  choice?: string
  /** Matching selections: left key -> right key. */
  pairs?: Record<string, string>
  /** Free-text answer for self-check questions. */
  text?: string
  /** Answer revealed (wrong MC/T/F "Reveal answer", or self-check "Show answer"). */
  revealed?: boolean
  /** Self-assessment for self-check questions. */
  mark?: 'right' | 'wrong'
}
