import { useEffect, useMemo, useReducer } from 'react'
import type { PracticeTest, Question, Response } from '../lib/types'

export type FeedbackMode = 'instant' | 'end'

export const PAGE_SIZE = 20

interface Progress {
  shuffle: boolean
  order: string[]
  page: number
  responses: Record<string, Response>
  submitted: boolean
}

interface State extends Progress {
  testId: string
  mode: FeedbackMode
}

type Action =
  | { type: 'selectTest'; test: PracticeTest }
  | { type: 'setMode'; mode: FeedbackMode }
  | { type: 'setShuffle'; shuffle: boolean; test: PracticeTest }
  | { type: 'setPage'; page: number }
  | { type: 'respond'; id: string; patch: Partial<Response> }
  | { type: 'submit' }
  | { type: 'restart'; test: PracticeTest }

const SETTINGS_KEY = 'practice-tests:settings'
const progressKey = (testId: string) => `practice-tests:progress:${testId}`

function shuffled<T>(items: T[]): T[] {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function makeOrder(test: PracticeTest, shuffle: boolean): string[] {
  const ids = test.questions.map((q) => q.id)
  return shuffle ? shuffled(ids) : ids
}

function freshProgress(test: PracticeTest, shuffle = false): Progress {
  return { shuffle, order: makeOrder(test, shuffle), page: 0, responses: {}, submitted: false }
}

function readJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

function loadProgress(test: PracticeTest): Progress {
  const saved = readJson<Progress>(progressKey(test.id))
  const ids = new Set(test.questions.map((q) => q.id))
  // Discard saved progress if the test's questions have changed since.
  if (
    !saved ||
    !Array.isArray(saved.order) ||
    saved.order.length !== ids.size ||
    !saved.order.every((id) => ids.has(id))
  ) {
    return freshProgress(test)
  }
  const lastPage = Math.max(0, Math.ceil(ids.size / PAGE_SIZE) - 1)
  return { ...saved, page: Math.min(Math.max(0, saved.page | 0), lastPage) }
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'selectTest':
      return { ...state, testId: action.test.id, ...loadProgress(action.test) }
    case 'setMode':
      return { ...state, mode: action.mode }
    case 'setShuffle':
      return { ...state, shuffle: action.shuffle, order: makeOrder(action.test, action.shuffle), page: 0 }
    case 'setPage':
      return { ...state, page: action.page }
    case 'respond':
      return {
        ...state,
        responses: {
          ...state.responses,
          [action.id]: { ...state.responses[action.id], ...action.patch },
        },
      }
    case 'submit':
      return { ...state, submitted: true, page: 0 }
    case 'restart':
      return { ...state, ...freshProgress(action.test, state.shuffle) }
  }
}

function init(tests: PracticeTest[]): State {
  const settings = readJson<{ testId?: string; mode?: FeedbackMode }>(SETTINGS_KEY)
  const test = tests.find((t) => t.id === settings?.testId) ?? tests[0]
  return {
    testId: test.id,
    mode: settings?.mode === 'end' ? 'end' : 'instant',
    ...loadProgress(test),
  }
}

export function useQuiz(tests: PracticeTest[]) {
  const [state, dispatch] = useReducer(reducer, tests, init)
  const test = tests.find((t) => t.id === state.testId) ?? tests[0]

  useEffect(() => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ testId: state.testId, mode: state.mode }))
  }, [state.testId, state.mode])

  useEffect(() => {
    const { shuffle, order, page, responses, submitted } = state
    localStorage.setItem(
      progressKey(state.testId),
      JSON.stringify({ shuffle, order, page, responses, submitted } satisfies Progress),
    )
  }, [state])

  const ordered = useMemo(() => {
    const byId = new Map(test.questions.map((q) => [q.id, q]))
    return state.order.map((id) => byId.get(id)).filter((q): q is Question => !!q)
  }, [test, state.order])

  const pageCount = Math.max(1, Math.ceil(ordered.length / PAGE_SIZE))
  const pageStart = state.page * PAGE_SIZE

  return {
    ...state,
    test,
    ordered,
    pageCount,
    pageStart,
    pageQuestions: ordered.slice(pageStart, pageStart + PAGE_SIZE),
    selectTest: (id: string) => {
      const next = tests.find((t) => t.id === id)
      if (next) dispatch({ type: 'selectTest', test: next })
    },
    setMode: (mode: FeedbackMode) => dispatch({ type: 'setMode', mode }),
    setShuffle: (shuffle: boolean) => dispatch({ type: 'setShuffle', shuffle, test }),
    setPage: (page: number) => dispatch({ type: 'setPage', page }),
    respond: (id: string, patch: Partial<Response>) => dispatch({ type: 'respond', id, patch }),
    submit: () => dispatch({ type: 'submit' }),
    restart: () => dispatch({ type: 'restart', test }),
  }
}

export type Quiz = ReturnType<typeof useQuiz>
