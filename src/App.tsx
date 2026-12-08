import { useEffect, useMemo } from 'react'
import { Pager } from './components/Pager'
import { ProgressBar } from './components/ProgressBar'
import { QuestionCard } from './components/QuestionCard'
import { Results } from './components/Results'
import { Toolbar } from './components/Toolbar'
import { score } from './lib/grading'
import { useQuiz } from './state/useQuiz'
import { tests } from './tests/registry'

export default function App() {
  if (tests.length === 0) {
    return (
      <main className="empty">
        No practice tests found. Add a markdown file to the <code>tests/</code> folder.
      </main>
    )
  }
  return <Quiz />
}

function Quiz() {
  const quiz = useQuiz(tests)
  const { answered, total } = useMemo(
    () => score(quiz.test.questions, quiz.responses),
    [quiz.test, quiz.responses],
  )

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [quiz.page, quiz.testId, quiz.submitted])

  return (
    <>
      <header className="top">
        <div className="top-inner">
          <h1>{quiz.test.title}</h1>
          <Toolbar tests={tests} quiz={quiz} />
          <ProgressBar answered={answered} total={total} />
        </div>
      </header>

      <main className="content">
        {quiz.submitted && quiz.page === 0 && (
          <Results questions={quiz.test.questions} responses={quiz.responses} onRetake={quiz.restart} />
        )}

        <Pager quiz={quiz} unanswered={total - answered} />

        {quiz.pageQuestions.map((q, i) => (
          <QuestionCard
            key={`${quiz.testId}-${q.id}`}
            question={q}
            position={quiz.pageStart + i + 1}
            response={quiz.responses[q.id]}
            mode={quiz.mode}
            submitted={quiz.submitted}
            onChange={(patch) => quiz.respond(q.id, patch)}
          />
        ))}

        <Pager quiz={quiz} unanswered={total - answered} />
      </main>
    </>
  )
}
