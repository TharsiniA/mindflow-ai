import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import { useSearchParams } from "react-router-dom";
import remarkGfm from "remark-gfm";
import { Button } from "@/components/ui/button";
import { apiClient, apiError } from "@/services/api-client";

type NoteSummary = {
  id: number;
  topic: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  mindMapId: number | null;
  nodeId: number | null;
};

type StudyNote = NoteSummary & { content: string };

export default function StudyNotesPage() {
  const [notes, setNotes] = useState<NoteSummary[]>([]);
  const [selected, setSelected] = useState<StudyNote | null>(null);
  const [topic, setTopic] = useState("");
  const [search, setSearch] = useState("");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [retry, setRetry] = useState(0);
  const [params] = useSearchParams();
  const noteId = params.get("note");

  useEffect(() => {
    if (!noteId || !/^\d+$/.test(noteId)) return;
    const controller = new AbortController();
    apiClient.get<StudyNote>(`/notes/${noteId}`, { signal: controller.signal })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        setSelected(data);
        setTitle(data.title);
        setContent(data.content);
        setEditing(false);
      })
      .catch((failure: unknown) => {
        if (!controller.signal.aborted) setError(apiError(failure));
      });
    return () => controller.abort();
  }, [noteId]);

  useEffect(() => {
    let active = true;
    apiClient
      .get<NoteSummary[]>("/notes")
      .then(({ data }) => {
        if (active) setNotes(data);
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
  }, [retry]);

  function showNote(note: StudyNote) {
    setSelected(note);
    setTitle(note.title);
    setContent(note.content);
    setEditing(false);
  }

  function updateLibrary(note: StudyNote) {
    setNotes((previous) => [
      note,
      ...previous.filter((item) => item.id !== note.id),
    ]);
    showNote(note);
  }

  async function perform(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
    } catch (failure) {
      setError(apiError(failure));
    } finally {
      setBusy(false);
    }
  }

  function generateNote() {
    if (!topic.trim()) {
      setError("Enter a topic.");
      return;
    }
    void perform(async () => {
      const { data } = await apiClient.post<StudyNote>("/notes/generate", {
        topic: topic.trim(),
      });
      updateLibrary(data);
      setTopic("");
      setNotice("Study note generated.");
    });
  }

  function openNote(id: number) {
    void perform(async () => {
      const { data } = await apiClient.get<StudyNote>(`/notes/${id}`);
      showNote(data);
    });
  }

  function saveNote() {
    if (!selected || !title.trim() || !content.trim()) {
      setError("Title and content are required.");
      return;
    }
    void perform(async () => {
      const { data } = await apiClient.put<StudyNote>(`/notes/${selected.id}`, {
        title: title.trim(),
        content,
      });
      updateLibrary(data);
      setNotice("Study note saved.");
    });
  }

  function deleteNote() {
    if (!selected || !window.confirm("Delete this study note?")) return;
    void perform(async () => {
      await apiClient.delete(`/notes/${selected.id}`);
      setNotes((previous) =>
        previous.filter((note) => note.id !== selected.id),
      );
      setSelected(null);
      setEditing(false);
      setNotice("Study note deleted.");
    });
  }

  async function copyNote() {
    if (!selected) return;
    try {
      await navigator.clipboard.writeText(selected.content);
      setNotice("Copied to clipboard.");
    } catch {
      setError("Clipboard unavailable. Download the note instead.");
    }
  }

  function downloadNote() {
    if (!selected) return;
    const blob = new Blob([selected.content], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `study-note-${selected.id}.md`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const visibleNotes = notes.filter((note) =>
    `${note.title} ${note.topic}`.toLowerCase().includes(search.toLowerCase()),
  );
  const fieldClass = "w-full rounded-lg border bg-background px-3 py-2";

  return (
    <main className="min-w-0 space-y-6">
      <header>
        <h1 className="text-3xl font-bold">Study Notes</h1>
        <p className="text-muted-foreground">
          Turn any topic into a personal learning resource.
        </p>
      </header>
      <form
        className="space-y-3 rounded-2xl border bg-card p-5"
        onSubmit={(event) => {
          event.preventDefault();
          generateNote();
        }}
      >
        <label className="block font-medium" htmlFor="note-topic">
          Topic
        </label>
        <input
          id="note-topic"
          className={fieldClass}
          value={topic}
          maxLength={500}
          disabled={busy || editing || loading}
          onChange={(event) => setTopic(event.target.value)}
          placeholder="e.g. Database normalization"
        />
        <Button disabled={busy || editing || loading} type="submit">
          {busy ? "Working…" : "Generate notes"}
        </Button>
      </form>
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="text-sm">
          {notice}
        </p>
      )}
      <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <section className="min-w-0 space-y-3 rounded-2xl border bg-card p-4">
          <h2 className="text-lg font-semibold">Notes library</h2>
          <label className="sr-only" htmlFor="note-search">
            Search notes
          </label>
          <input
            id="note-search"
            className={fieldClass}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search notes"
          />
          {loading ? (
            <p>Loading notes…</p>
          ) : (
            <>
              <Button
                variant="outline"
                disabled={busy || editing}
                onClick={() => {
                  setLoading(true);
                  setError("");
                  setRetry((value) => value + 1);
                }}
              >
                Refresh library
              </Button>
              {visibleNotes.length === 0 && (
                <p className="text-muted-foreground">No notes found.</p>
              )}
              {visibleNotes.map((note) => (
                <button
                  key={note.id}
                  type="button"
                  disabled={busy || editing}
                  aria-pressed={selected?.id === note.id}
                  onClick={() => openNote(note.id)}
                  className="block w-full break-words rounded-lg border p-3 text-left hover:bg-muted aria-pressed:bg-muted"
                >
                  <span className="block font-medium">{note.title}</span>
                  <span className="text-sm text-muted-foreground">
                    {note.topic}
                  </span>
                </button>
              ))}
            </>
          )}
        </section>
        <section className="min-w-0 space-y-4 rounded-2xl border bg-card p-5">
          {!selected ? (
            <p className="text-muted-foreground">
              Select or generate a note to start learning.
            </p>
          ) : editing ? (
            <form
              className="space-y-3"
              onSubmit={(event) => {
                event.preventDefault();
                saveNote();
              }}
            >
              <label htmlFor="note-title">Title</label>
              <input
                id="note-title"
                className={fieldClass}
                value={title}
                maxLength={200}
                disabled={busy}
                onChange={(event) => setTitle(event.target.value)}
              />
              <label htmlFor="note-content">Markdown content</label>
              <textarea
                id="note-content"
                className={fieldClass}
                rows={14}
                value={content}
                maxLength={50000}
                disabled={busy}
                onChange={(event) => setContent(event.target.value)}
              />
              <div className="flex flex-wrap gap-2">
                <Button disabled={busy} type="submit">
                  Save note
                </Button>
                <Button
                  disabled={busy}
                  type="button"
                  variant="outline"
                  onClick={() => showNote(selected)}
                >
                  Cancel
                </Button>
              </div>
            </form>
          ) : (
            <>
              <h2 className="break-words text-2xl font-bold">
                {selected.title}
              </h2>
              <div className="flex flex-wrap gap-2">
                <Button disabled={busy} onClick={() => setEditing(true)}>
                  Edit note
                </Button>
                <Button variant="outline" onClick={() => void copyNote()}>
                  Copy
                </Button>
                <Button variant="outline" onClick={downloadNote}>
                  Download Markdown
                </Button>
                <Button
                  variant="destructive"
                  disabled={busy}
                  onClick={deleteNote}
                >
                  Delete note
                </Button>
              </div>
              <article className="min-w-0 space-y-3 break-words leading-relaxed [&_h1]:text-2xl [&_h2]:text-xl [&_h3]:text-lg [&_h1]:font-bold [&_h2]:font-semibold [&_h3]:font-semibold [&_h2]:pt-2 [&_h3]:pt-1 [&_ul]:list-disc [&_ol]:list-decimal [&_ul]:pl-6 [&_ol]:pl-6 [&_ul]:space-y-1 [&_ol]:space-y-1 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-muted [&_pre]:p-3 [&_:not(pre)>code]:rounded [&_:not(pre)>code]:bg-muted [&_:not(pre)>code]:px-1.5 [&_:not(pre)>code]:py-0.5 [&_:not(pre)>code]:text-sm [&_blockquote]:border-l-4 [&_blockquote]:border-brand/40 [&_blockquote]:pl-4 [&_blockquote]:text-muted-foreground [&_a]:underline [&_table]:block [&_table]:overflow-x-auto [&_td]:border [&_td]:p-2 [&_th]:border [&_th]:bg-muted/60 [&_th]:p-2 [&_th]:font-semibold">
                <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml>
                  {selected.content}
                </ReactMarkdown>
              </article>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
