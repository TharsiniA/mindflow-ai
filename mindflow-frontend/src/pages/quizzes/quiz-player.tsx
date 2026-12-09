import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { apiClient, apiError } from "@/services/api-client";
import { Button } from "@/components/ui/button";

type Option = { id: number; optionLabel: string; optionText: string };
type Question = {
  id: number;
  questionText: string;
  questionOrder: number;
  options: Option[];
};
type Quiz = { id: number; title: string; questions: Question[] };
type AnswerResult = {
  questionId: number;
  questionText: string;
  selectedOptionText: string;
  correctOptionText: string;
  correct: boolean;
};
type Result = {
  attemptId: number;
  score: number;
  totalQuestions: number;
  percentage: number;
  submittedAt: string;
  answers: AnswerResult[];
};

export default function QuizPlayer() {
  const { id } = useParams();
  return <Player key={id} id={id ?? ""} />;
}

function Player({ id }: { id: string }) {
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [history, setHistory] = useState<Result[]>([]);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [index, setIndex] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [historyError, setHistoryError] = useState("");

  useEffect(() => {
    let active = true;
    apiClient
      .get<Quiz>(`/quizzes/${id}`)
      .then(({ data }) => {
        if (active) setQuiz(data);
      })
      .catch((failure) => {
        if (active) setError(apiError(failure));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    apiClient
      .get<Result[]>(`/quizzes/${id}/attempts`)
      .then(({ data }) => {
        if (active) setHistory(data);
      })
      .catch((failure) => {
        if (active) setHistoryError(apiError(failure));
      });
    return () => {
      active = false;
    };
  }, [id]);

  const questions = quiz?.questions ?? [];
  const question = questions[index];
  const answered = questions.filter(
    (item) => answers[item.id] !== undefined,
  ).length;

  async function submit() {
    if (busy || !questions.length || answered !== questions.length) return;
    setBusy(true);
    setError("");
    try {
      const { data } = await apiClient.post<Result>(`/quizzes/${id}/submit`, {
        answers: questions.map((item) => ({
          questionId: item.id,
          selectedOptionId: answers[item.id],
        })),
      });
      setResult(data);
      setHistory((previous) => [
        data,
        ...previous.filter((item) => item.attemptId !== data.attemptId),
      ]);
    } catch (failure) {
      setError(apiError(failure));
    } finally {
      setBusy(false);
    }
  }

  function retake() {
    setAnswers({});
    setIndex(0);
    setResult(null);
    setError("");
  }

  async function review(attemptId: number) {
    if (busy) return;
    if (!result && answered > 0 && !window.confirm("Discard current answers?"))
      return;
    setBusy(true);
    setError("");
    try {
      const { data } = await apiClient.get<Result>(
        `/quizzes/attempts/${attemptId}`,
      );
      setResult(data);
    } catch (failure) {
      setError(apiError(failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="space-y-6">
      <Link className="text-sm text-brand" to="/quizzes">
        Back to quizzes
      </Link>
      <h1 className="break-words text-3xl font-bold">
        {quiz?.title ?? "Quiz player"}
      </h1>
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      {loading && <p role="status">Loading quiz…</p>}
      {!loading && !quiz && (
        <Button onClick={() => window.location.reload()}>Retry</Button>
      )}
      {quiz && !result && !question && <p>No questions available.</p>}
      {quiz && !result && question && (
        <section className="space-y-5 rounded-2xl border bg-card p-5">
          <p>
            Question {index + 1} of {questions.length} · {answered} answered
          </p>
          <progress
            aria-label="Quiz progress"
            className="w-full"
            value={answered}
            max={questions.length}
          />
          <fieldset disabled={busy} className="space-y-3">
            <legend className="mb-3 break-words text-xl font-semibold">
              {question.questionText}
            </legend>
            {question.options.map((option) => (
              <label
                key={option.id}
                className="flex cursor-pointer items-start gap-3 rounded-lg border p-4"
              >
                <input
                  type="radio"
                  name={`question-${question.id}`}
                  checked={answers[question.id] === option.id}
                  onChange={() =>
                    setAnswers((previous) => ({
                      ...previous,
                      [question.id]: option.id,
                    }))
                  }
                />
                <span className="min-w-0 break-words">
                  {option.optionLabel}. {option.optionText}
                </span>
              </label>
            ))}
          </fieldset>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              disabled={busy || index === 0}
              onClick={() => setIndex(index - 1)}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              disabled={busy || index === questions.length - 1}
              onClick={() => setIndex(index + 1)}
            >
              Next
            </Button>
            <Button
              disabled={busy || answered !== questions.length}
              onClick={() => void submit()}
            >
              {busy ? "Please wait…" : "Submit quiz"}
            </Button>
          </div>
          {answered !== questions.length && (
            <p className="text-sm text-muted-foreground">
              Answer every question before submitting.
            </p>
          )}
        </section>
      )}
      {result && (
        <section className="space-y-4 rounded-2xl border bg-card p-5">
          <h2 className="text-2xl font-bold">Quiz results</h2>
          <p className="text-3xl font-bold text-brand">
            {result.score}/{result.totalQuestions} · {result.percentage}%
          </p>
          <Button disabled={busy} onClick={retake}>
            Retake quiz
          </Button>
          <h3 className="text-lg font-semibold">Answer review</h3>
          {result.answers.map((answer) => (
            <article
              key={answer.questionId}
              className={`space-y-2 rounded-xl border p-4 ${
                answer.correct
                  ? "border-emerald-500/30 bg-emerald-500/5"
                  : "border-destructive/30 bg-destructive/5"
              }`}
            >
              <p className="font-semibold">{answer.questionText}</p>
              <p
                className={`text-sm font-semibold ${
                  answer.correct
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-destructive"
                }`}
              >
                {answer.correct ? "Correct" : "Incorrect"}
              </p>
              <p className="text-sm">Your answer: {answer.selectedOptionText}</p>
              <p className="text-sm font-medium">Correct answer: {answer.correctOptionText}</p>
            </article>
          ))}
        </section>
      )}
      {quiz && (
        <section className="space-y-3 rounded-2xl border bg-card p-5">
          <h2 className="text-xl font-semibold">Attempt history</h2>
          {historyError && <p className="text-destructive">{historyError}</p>}
          {!historyError && !history.length && <p>No previous attempts.</p>}
          {history.map((attempt) => (
            <div
              key={attempt.attemptId}
              className="flex flex-wrap items-center justify-between gap-3 border-b py-3"
            >
              <div>
                <p>
                  {attempt.score}/{attempt.totalQuestions} ·{" "}
                  {attempt.percentage}%
                </p>
                <p className="text-sm text-muted-foreground">
                  {new Date(attempt.submittedAt).toLocaleString()}
                </p>
              </div>
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => void review(attempt.attemptId)}
              >
                Review attempt {attempt.attemptId}
              </Button>
            </div>
          ))}
        </section>
      )}
    </main>
  );
}
