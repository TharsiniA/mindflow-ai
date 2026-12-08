import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { apiClient, apiError } from "@/services/api-client";
import { Button } from "@/components/ui/button";

type Difficulty = "EASY" | "MEDIUM" | "HARD";
type Quiz = {
  id: number;
  title: string;
  description: string;
  sourceType: string;
  difficulty: Difficulty;
  totalQuestions: number;
  createdAt: string;
};
type MindMap = { id: number; title: string };

export default function QuizPage() {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [maps, setMaps] = useState<MindMap[]>([]);
  const [source, setSource] = useState("topic");
  const [topic, setTopic] = useState("");
  const [mapId, setMapId] = useState("");
  const [difficulty, setDifficulty] = useState<Difficulty>("MEDIUM");
  const [count, setCount] = useState(5);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiClient.get<Quiz[]>("/quizzes"),
      apiClient.get<MindMap[]>("/mindmaps"),
    ])
      .then(([quizResponse, mapResponse]) => {
        if (!active) return;
        setQuizzes(quizResponse.data);
        setMaps(mapResponse.data);
      })
      .catch((failure: unknown) => {
        if (active) setError(apiError(failure));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [revision]);

  function refresh() {
    setLoading(true);
    setError("");
    setRevision((value) => value + 1);
  }

  async function generate() {
    if (busy || loading) return;
    setError("");
    setNotice("");
    if (source === "topic" && !topic.trim()) {
      setError("Enter a topic.");
      return;
    }
    if (source === "mindmap" && !maps.some((map) => String(map.id) === mapId)) {
      setError("Select a mind map.");
      return;
    }
    setBusy(true);
    try {
      const { data } = await apiClient.post<Quiz>("/quizzes/generate", {
        ...(source === "topic"
          ? { topic: topic.trim() }
          : { mindMapId: Number(mapId) }),
        difficulty,
        numberOfQuestions: count,
      });
      setQuizzes((previous) => [
        data,
        ...previous.filter((quiz) => quiz.id !== data.id),
      ]);
      setSearch("");
      setNotice("Quiz generated successfully.");
    } catch (failure) {
      setError(apiError(failure));
    } finally {
      setBusy(false);
    }
  }

  const filtered = quizzes.filter((quiz) =>
    `${quiz.title} ${quiz.description} ${quiz.difficulty}`
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );
  const fieldClass =
    "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm";

  return (
    <main className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold">Quizzes</h1>
        <p className="mt-2 text-muted-foreground">
          Create personalized practice quizzes from your learning topics.
        </p>
      </header>
      {error && (
        <p
          role="alert"
          className="rounded-lg border border-destructive p-3 text-destructive"
        >
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="rounded-lg border border-border p-3">
          {notice}
        </p>
      )}
      <section className="space-y-4 rounded-2xl border border-border bg-card p-5">
        <h2 className="text-xl font-semibold">Generate a quiz</h2>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void generate();
          }}
        >
          <fieldset
            disabled={busy || loading}
            className="grid gap-4 sm:grid-cols-2"
          >
            <label className="space-y-2 text-sm font-medium">
              <span>Quiz source</span>
              <select
                className={fieldClass}
                value={source}
                onChange={(event) => setSource(event.target.value)}
              >
                <option value="topic">Topic</option>
                <option value="mindmap">Mind map</option>
              </select>
            </label>
            {source === "topic" ? (
              <label className="space-y-2 text-sm font-medium">
                <span>Topic</span>
                <input
                  className={fieldClass}
                  maxLength={200}
                  value={topic}
                  onChange={(event) => setTopic(event.target.value)}
                  placeholder="e.g. Database normalization"
                />
              </label>
            ) : (
              <label className="space-y-2 text-sm font-medium">
                <span>Mind map</span>
                <select
                  aria-label="Mind map"
                  className={fieldClass}
                  value={mapId}
                  onChange={(event) => setMapId(event.target.value)}
                >
                  <option value="">Select a mind map</option>
                  {maps.map((map) => (
                    <option key={map.id} value={map.id}>
                      {map.title}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="space-y-2 text-sm font-medium">
              <span>Difficulty</span>
              <select
                className={fieldClass}
                value={difficulty}
                onChange={(event) =>
                  setDifficulty(event.target.value as Difficulty)
                }
              >
                <option value="EASY">Easy</option>
                <option value="MEDIUM">Medium</option>
                <option value="HARD">Hard</option>
              </select>
            </label>
            <label className="space-y-2 text-sm font-medium">
              <span>Question count</span>
              <select
                className={fieldClass}
                value={count}
                onChange={(event) => setCount(Number(event.target.value))}
              >
                {[5, 10, 15, 20].map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </label>
          </fieldset>
          <Button type="submit" disabled={busy || loading}>
            {busy ? "Generating quiz…" : "Generate quiz"}
          </Button>
        </form>
      </section>
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold">Quiz library</h2>
          <Button
            variant="outline"
            disabled={loading || busy}
            onClick={refresh}
          >
            Refresh library
          </Button>
        </div>
        <input
          aria-label="Search quizzes"
          className={fieldClass}
          placeholder="Search quizzes…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        {loading ? (
          <p role="status">Loading quizzes…</p>
        ) : filtered.length === 0 ? (
          <p className="text-muted-foreground">No quizzes found.</p>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {filtered.map((quiz) => (
              <article
                key={quiz.id}
                className="min-w-0 space-y-3 rounded-xl border border-border bg-card p-5"
              >
                <h3 className="break-words text-lg font-semibold">
                  {quiz.title}
                </h3>
                <p className="break-words text-sm text-muted-foreground">
                  {quiz.description}
                </p>
                <div className="flex flex-wrap gap-2 text-xs">
                  <span className="rounded-full bg-brand/10 px-3 py-1 text-brand">
                    {quiz.difficulty}
                  </span>
                  <span className="rounded-full border px-3 py-1">
                    {quiz.totalQuestions} questions
                  </span>
                  <span className="rounded-full border px-3 py-1">
                    {quiz.sourceType === "TOPIC" ? "Topic" : "Mind map"}
                  </span>
                </div>
                <Button asChild>
                  <Link to={`/quizzes/${quiz.id}`}>Open quiz</Link>
                </Button>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
