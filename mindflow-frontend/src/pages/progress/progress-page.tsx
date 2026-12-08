import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { apiClient } from '@/services/api-client'
import { Button } from '@/components/ui/button'

type Overview = {
  totalMindMaps: number
  totalStudyNotes: number
  totalQuizzes: number
  completedQuizzes: number
  totalQuizAttempts: number
  totalQuestionsAnswered: number
  totalCorrectAnswers: number
  averageScore: number
  bestScore: number
  accuracy: number
}

type Attempt = {
  attemptId: number
  quizId: number
  quizTitle: string
  difficulty: string
  score: number
  totalQuestions: number
  percentage: number
  submittedAt: string
}

type Activity = {
  referenceId: number
  activityType: string
  title: string
  description: string
  activityTime: string
}

type ProgressData = {
  overview: Overview
  attempts: Attempt[]
  activities: Activity[]
}

function formatDate(value: string) {
  return new Date(value).toLocaleString()
}

function percentage(value: number) {
  return `${Number(value.toFixed(1))}%`
}

export default function ProgressPage() {
  const [data, setData] = useState<ProgressData | null>(null)
  const [error, setError] = useState(false)
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    let active = true
    Promise.all([
      apiClient.get<Overview>('/progress/overview'),
      apiClient.get<Attempt[]>('/progress/quiz-performance'),
      apiClient.get<Activity[]>('/progress/activity'),
    ])
      .then(([overview, attempts, activities]) => {
        if (active) {
          setData({
            overview: overview.data,
            attempts: attempts.data,
            activities: activities.data,
          })
        }
      })
      .catch(() => {
        if (active) setError(true)
      })
    return () => {
      active = false
    }
  }, [retry])

  if (error) {
    return (
      <section className="space-y-4 rounded-2xl border border-border bg-card p-6">
        <h1 className="text-2xl font-bold">Learning progress</h1>
        <p role="alert">Unable to load learning progress.</p>
        <Button onClick={() => {
            setError(false)
            setData(null)
            setRetry(value => value + 1)
          }}>
          Try again
        </Button>
      </section>
    )
  }

  if (!data) return <p role="status">Loading learning progress…</p>

  const { overview, attempts, activities } = data
  const orderedAttempts = [...attempts].sort((a, b) => a.submittedAt.localeCompare(b.submittedAt) || a.attemptId - b.attemptId)
  const chartData = orderedAttempts.map((attempt, index) => ({
    ...attempt,
    sequence: index + 1,
  }))
  const statistics = [
    ['Mind maps', overview.totalMindMaps],
    ['Study notes', overview.totalStudyNotes],
    ['Quizzes', overview.totalQuizzes],
    ['Completed quizzes', overview.completedQuizzes],
    ['Quiz attempts', overview.totalQuizAttempts],
    ['Questions answered', overview.totalQuestionsAnswered],
    ['Correct answers', overview.totalCorrectAnswers],
    ['Average score', percentage(overview.averageScore)],
    ['Best score', percentage(overview.bestScore)],
    ['Accuracy', percentage(overview.accuracy)],
  ] as const

  return (
    <main className="min-w-0 space-y-6">
      <header>
        <p className="text-sm font-semibold text-brand">Your learning journey</p>
        <h1 className="text-3xl font-bold">Learning progress</h1>
        <p className="mt-2 text-muted-foreground">Track your practice, performance and learning activity.</p>
      </header>
      <section aria-label="Progress statistics" className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {statistics.map(([label, value]) => (
          <article key={label} className="min-w-0 rounded-2xl border border-border bg-card p-4">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p data-testid={`progress-${label}`} className="mt-2 text-2xl font-bold text-brand">{value}</p>
          </article>
        ))}
      </section>
      <section aria-label="Quiz performance" className="min-w-0 rounded-2xl border border-border bg-card p-4 sm:p-6">
        <h2 className="text-xl font-semibold">Quiz performance</h2>
        {attempts.length === 0 ? (
          <div className="space-y-3 py-8 text-center">
            <p className="text-muted-foreground">No quiz attempts yet.</p>
            <Link className="font-semibold text-brand underline" to="/quizzes">Practice a quiz</Link>
          </div>
        ) : (
          <>
            <p className="my-2 text-sm text-muted-foreground">Score percentage by attempt, oldest to newest.</p>
            <div className="h-64 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 12, right: 12, bottom: 8, left: -15 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                  <XAxis dataKey="sequence" />
                  <YAxis domain={[0, 100]} unit="%" />
                  <Tooltip />
                  <Line type="monotone" dataKey="percentage" name="Score (%)" stroke="#8b5cf6" strokeWidth={3} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 space-y-2">
              {[...orderedAttempts].reverse().map(attempt => (
                <article key={attempt.attemptId} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border p-3">
                  <div className="min-w-0 break-words">
                    <Link to={`/quizzes/${attempt.quizId}`} className="font-medium text-brand">{attempt.quizTitle}</Link>
                    <p className="text-xs text-muted-foreground">{attempt.difficulty} · {formatDate(attempt.submittedAt)}</p>
                  </div>
                  <p className="font-semibold">{attempt.score}/{attempt.totalQuestions} · {percentage(attempt.percentage)}</p>
                </article>
              ))}
            </div>
          </>
        )}
      </section>
      <section aria-label="Recent learning activity" className="rounded-2xl border border-border bg-card p-4 sm:p-6">
        <h2 className="text-xl font-semibold">Recent learning activity</h2>
        {activities.length === 0 ? (
          <p className="py-6 text-muted-foreground">No learning activity yet.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {activities.map(activity => (
              <article key={`${activity.activityType}-${activity.referenceId}-${activity.activityTime}`} className="border-b border-border pb-3 last:border-0">
                <p className="text-xs font-medium text-brand">{activity.activityType.replaceAll('_', ' ')}</p>
                <p className="break-words font-semibold">{activity.title}</p>
                <p className="break-words text-sm text-muted-foreground">{activity.description}</p>
                <p className="text-xs text-muted-foreground">{formatDate(activity.activityTime)}</p>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  )
}
