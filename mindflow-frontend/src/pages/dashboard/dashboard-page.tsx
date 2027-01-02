import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Network, BookOpen, ListChecks, Target, Layers, MessageSquare, ArrowRight, Sparkles } from "lucide-react";
import { apiClient, apiError } from "@/services/api-client";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";

type Overview = {
  totalMindMaps: number;
  totalStudyNotes: number;
  totalQuizzes: number;
  completedQuizzes: number;
  totalQuizAttempts: number;
  averageScore: number;
  bestScore: number;
  accuracy: number;
};
type Performance = {
  attemptId: number;
  quizTitle: string;
  percentage: number;
  submittedAt: string;
};
type Activity = {
  referenceId: number;
  activityType: string;
  title: string;
  description: string;
  activityTime: string;
};
type Data = {
  overview: Overview;
  performance: Performance[];
  activity: Activity[];
};
const panel = "min-w-0 rounded-2xl border border-border bg-card p-5 shadow-sm";

function resourcePath(activity: Activity) {
  if (activity.activityType === "MIND_MAP_CREATED") return `/mindmaps/${activity.referenceId}`;
  if (activity.activityType === "STUDY_NOTE_CREATED") return `/notes?note=${activity.referenceId}`;
  return `/quizzes/${activity.referenceId}`;
}

function nextStep(overview: Overview) {
  if (!overview.totalMindMaps) return { title: "Visualize your first topic", detail: "Create a mind map to connect the concepts you are learning.", path: "/mindmaps", action: "Create mind map" };
  if (!overview.totalStudyNotes) return { title: "Deepen your understanding", detail: "Turn a topic or concept into structured study notes.", path: "/notes", action: "Create study notes" };
  if (!overview.totalQuizzes || !overview.totalQuizAttempts) return { title: "Check your knowledge", detail: "Practice with a quiz and unlock your learning accuracy trends.", path: "/quizzes", action: "Practice quiz" };
  if (overview.accuracy < 70) return { title: "Review concepts and try again", detail: "Use flashcards for active recall before your next quiz.", path: "/flashcards", action: "Review flashcards" };
  return { title: "Go deeper with your saved notes", detail: "Ask the Study Assistant a specific question and review supporting excerpts.", path: "/study-assistant", action: "Ask your notes" };
}
export default function DashboardPage() {
  const { user, logout } = useAuth();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };
    Promise.all([
      apiClient.get<Overview>("/progress/overview", options),
      apiClient.get<Performance[]>("/progress/quiz-performance", options),
      apiClient.get<Activity[]>("/progress/activity", options),
    ])
      .then(([o, p, a]) => {
        if (!controller.signal.aborted)
          setData({ overview: o.data, performance: p.data, activity: a.data });
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(apiError(e));
      });
    return () => controller.abort();
  }, [revision]);
  const stats = data
    ? [
        {
          label: "Mind maps",
          value: data.overview.totalMindMaps,
          Icon: Network,
        },
        {
          label: "Study notes",
          value: data.overview.totalStudyNotes,
          Icon: BookOpen,
        },
        {
          label: "Quizzes",
          value: data.overview.totalQuizzes,
          Icon: ListChecks,
        },
        {
          label: "Learning accuracy",
          value: `${data.overview.accuracy}%`,
          Icon: Target,
        },
      ]
    : [];
  const resources =
    data?.activity
      .filter((a) =>
        ["MIND_MAP_CREATED", "STUDY_NOTE_CREATED", "QUIZ_GENERATED"].includes(
          a.activityType,
        ),
      )
      .slice(0, 5) ?? [];
  const recommendation = data ? nextStep(data.overview) : null;
  const latestResource = resources[0];
  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-border bg-card p-6 sm:p-8">
        <p className="text-sm font-semibold text-brand">
          Your learning workspace
        </p>
        <h1 className="mt-2 break-words text-3xl font-bold tracking-tight">
          Welcome, {user?.fullName}
        </h1>
        <p className="mt-2 break-all text-sm text-muted-foreground">
          {user?.email}
        </p>
        <p className="mt-3 text-muted-foreground">
          Connect ideas, build knowledge and track your progress.
        </p>
        <Button variant="outline" className="mt-4" onClick={logout}>
          Sign out
        </Button>
      </section>
      <section aria-label="Quick actions" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {[
          { label: "Generate mind map", path: "/mindmaps", Icon: Network },
          { label: "Generate study notes", path: "/notes", Icon: BookOpen },
          { label: "Create quiz", path: "/quizzes", Icon: ListChecks },
          { label: "Review flashcards", path: "/flashcards", Icon: Layers },
          { label: "Ask study assistant", path: "/study-assistant", Icon: MessageSquare },
        ].map(({ label, path, Icon }) => (
          <Link
            key={path}
            to={path}
            className={`${panel} flex items-center gap-3 font-semibold hover:border-brand focus-visible:outline-2`}
          >
            <Icon className="size-5 shrink-0 text-brand" />
            {label}
          </Link>
        ))}
      </section>
      {error ? (
        <section className={panel} role="alert">
          <h2 className="font-semibold">Unable to load dashboard</h2>
          <p className="my-3 text-sm text-muted-foreground">{error}</p>
          <Button
            onClick={() => {
              setError("");
              setData(null);
              setRevision((v) => v + 1);
            }}
          >
            Try again
          </Button>
        </section>
      ) : !data ? (
        <section
          aria-label="Loading dashboard"
          aria-busy="true"
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl bg-muted" />
          ))}
        </section>
      ) : (
        <>
          <section
            aria-label="Learning statistics"
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            {stats.map(({ label, value, Icon }) => (
              <div key={label} className={panel}>
                <Icon className="mb-4 size-5 text-brand" />
                <p className="text-sm text-muted-foreground">{label}</p>
                <p
                  className="mt-1 text-3xl font-bold tabular-nums"
                  data-testid={`stat-${label}`}
                >
                  {value}
                </p>
              </div>
            ))}
          </section>
          {recommendation && (
            <section aria-label="Recommended next step" className="grid gap-4 lg:grid-cols-2">
              <div className="min-w-0 rounded-2xl border border-brand/25 bg-brand/5 p-5">
                <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-brand"><Sparkles className="size-4" /> Recommended next step</div>
                <h2 className="text-lg font-bold">{recommendation.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{recommendation.detail}</p>
                <Link to={recommendation.path} className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-brand hover:underline">{recommendation.action} <ArrowRight className="size-4" /></Link>
              </div>
              <div className={panel}>
                <h2 className="text-lg font-semibold">Continue learning</h2>
                {latestResource ? <>
                  <p className="mt-2 break-words font-medium">{latestResource.title}</p>
                  <p className="mt-1 break-words text-sm text-muted-foreground">{latestResource.description}</p>
                  <Link to={resourcePath(latestResource)} className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-brand">Open resource <ArrowRight className="size-4" /></Link>
                </> : <p className="mt-2 text-sm text-muted-foreground">Your newest learning resource will appear here so you can pick up where you left off.</p>}
              </div>
            </section>
          )}
          <div className="grid gap-4 xl:grid-cols-3">
            <section className={`${panel} xl:col-span-2`}>
              <h2 className="text-lg font-semibold">Quiz performance</h2>
              <p className="mb-5 text-sm text-muted-foreground">
                Scores across your recent attempts
              </p>
              {data.performance.length ? (
                <div
                  className="h-64 w-full"
                  role="img"
                  aria-label="Quiz score trend"
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={data.performance
                        .slice(-20)
                        .map((p, i) => ({ ...p, attempt: i + 1 }))}
                    >
                      <XAxis dataKey="attempt" />
                      <YAxis domain={[0, 100]} width={40} />
                      <Tooltip
                        contentStyle={{
                          background: "var(--card)",
                          color: "var(--foreground)",
                          border: "1px solid var(--border)",
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="percentage"
                        name="Score (%)"
                        stroke="#8b5cf6"
                        fill="#8b5cf6"
                        fillOpacity={0.15}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="grid h-48 place-items-center text-center text-muted-foreground">
                  Complete a quiz to see your performance.
                </p>
              )}
            </section>
            <section className={panel}>
              <h2 className="text-lg font-semibold">Learning performance</h2>
              {[
                ["Average score", `${data.overview.averageScore}%`],
                ["Best score", `${data.overview.bestScore}%`],
                ["Completed quizzes", data.overview.completedQuizzes],
                ["Quiz attempts", data.overview.totalQuizAttempts],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="flex justify-between gap-2 border-b border-border py-4 text-sm"
                >
                  <span className="text-muted-foreground">{label}</span>
                  <strong>{value}</strong>
                </div>
              ))}
              <Link
                className="mt-4 inline-block text-sm font-semibold text-brand"
                to="/progress"
              >
                View progress
              </Link>
            </section>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <section className={panel}>
              <h2 className="text-lg font-semibold">Recent activity</h2>
              {data.activity.length ? (
                data.activity.slice(0, 6).map((a, i) => (
                  <div
                    key={`${a.activityType}-${a.referenceId}-${i}`}
                    className="border-b border-border py-3"
                  >
                    <p className="break-words font-medium">{a.title}</p>
                    <p className="break-words text-sm text-muted-foreground">
                      {a.description}
                    </p>
                    <time className="text-xs text-muted-foreground">
                      {new Date(a.activityTime).toLocaleString()}
                    </time>
                  </div>
                ))
              ) : (
                <p className="py-6 text-sm text-muted-foreground">
                  No learning activity yet.
                </p>
              )}
            </section>
            <section className={panel}>
              <h2 className="text-lg font-semibold">
                Recent learning resources
              </h2>
              {resources.length ? (
                resources.map((a, i) => (
                  <Link
                    key={`${a.activityType}-${a.referenceId}-${i}`}
                    to={resourcePath(a)}
                    className="block break-words border-b border-border py-4 font-medium hover:text-brand"
                  >
                    {a.title}
                  </Link>
                ))
              ) : (
                <p className="py-6 text-sm text-muted-foreground">
                  Your generated resources will appear here.
                </p>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
