import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiClient, apiError } from "@/services/api-client";
import { Button } from "@/components/ui/button";

type Props = {
  mindMapId: number;
  nodeId?: number;
  label: string;
  dirty: boolean;
};

type Note = { id: number; title: string };
type Difficulty = "EASY" | "MEDIUM" | "HARD";

export default function NodeLearningPanel({
  mindMapId,
  nodeId,
  label,
  dirty,
}: Props) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [difficulty, setDifficulty] = useState<Difficulty>("MEDIUM");
  const [count, setCount] = useState(5);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(Boolean(nodeId && !dirty));
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!nodeId || dirty) return;
    let active = true;
    apiClient
      .get<Note[]>(`/notes/mindmaps/${mindMapId}/nodes/${nodeId}`)
      .then(({ data }) => {
        if (active) setNotes(data);
      })
      .catch((cause: unknown) => {
        if (active) setError(apiError(cause));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [mindMapId, nodeId, dirty]);

  async function generate(kind: "note" | "quiz") {
    if (!nodeId || dirty || busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (kind === "note") {
        const { data } = await apiClient.post<Note>(
          "/notes/generate/from-node",
          {
            mindMapId,
            nodeId,
          },
        );
        setNotes((previous) => [
          data,
          ...previous.filter((note) => note.id !== data.id),
        ]);
        setNotice("Node study note generated successfully.");
      } else {
        await apiClient.post("/quizzes/generate", {
          mindMapId,
          nodeId,
          difficulty,
          numberOfQuestions: count,
        });
        setNotice(
          "Node quiz generated successfully. Available in the quiz library once enabled.",
        );
      }
    } catch (cause) {
      setError(apiError(cause));
    } finally {
      setBusy(false);
    }
  }

  async function refreshNotes() {
    if (!nodeId || dirty || busy) return;
    setLoading(true);
    setError("");
    try {
      const { data } = await apiClient.get<Note[]>(
        `/notes/mindmaps/${mindMapId}/nodes/${nodeId}`,
      );
      setNotes(data);
    } catch (cause) {
      setError(apiError(cause));
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      className="space-y-4 rounded-xl border bg-card p-4"
      aria-label="Node learning"
    >
      <h2 className="text-lg font-semibold">Learn about {label}</h2>
      {!nodeId || dirty ? (
        <p>Save the graph before generating learning resources.</p>
      ) : (
        <>
          <div className="flex flex-wrap items-end gap-3">
            <Button
              disabled={busy || loading}
              onClick={() => void generate("note")}
            >
              Generate node notes
            </Button>
            <label className="flex flex-col gap-1">
              Difficulty
              <select
                className="rounded border bg-background p-2"
                value={difficulty}
                disabled={busy}
                onChange={(event) =>
                  setDifficulty(event.target.value as Difficulty)
                }
              >
                <option value="EASY">Easy</option>
                <option value="MEDIUM">Medium</option>
                <option value="HARD">Hard</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              Questions
              <select
                className="rounded border bg-background p-2"
                value={count}
                disabled={busy}
                onChange={(event) => setCount(Number(event.target.value))}
              >
                {[5, 10, 15, 20].map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </label>
            <Button
              disabled={busy || loading}
              onClick={() => void generate("quiz")}
            >
              Generate node quiz
            </Button>
          </div>
          {busy && <p role="status">Generating learning resource…</p>}
          {error && (
            <p role="alert" className="text-destructive">
              {error}
            </p>
          )}
          {notice && <p role="status">{notice}</p>}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-medium">Related study notes</h3>
            <Button
              variant="outline"
              disabled={busy || loading}
              onClick={() => void refreshNotes()}
            >
              Refresh notes
            </Button>
          </div>
          {notes.length ? (
            <ul className="space-y-2">
              {notes.map((note) => (
                <li key={note.id} className="break-words">
                  {note.title}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              No related notes loaded.
            </p>
          )}
          <Link className="underline" to="/notes">
            Open study notes library
          </Link>
        </>
      )}
    </section>
  );
}
