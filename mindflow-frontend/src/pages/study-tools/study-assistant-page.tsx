import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { apiClient, apiError } from "@/services/api-client";

type Source = { id: string; noteId: number; title: string; excerpt: string };
type Answer = { answer: string; sources: Source[] };

export default function StudyAssistantPage() {
  const [question, setQuestion] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [error, setError] = useState("");
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <h1 className="text-3xl font-bold">Study Assistant</h1>
        <p className="mt-2 text-muted-foreground">Ask a question and get a grounded answer using relevant excerpts from your saved study notes.</p>
      </header>
      <form className="space-y-4 rounded-2xl border bg-card p-5" onSubmit={async (event) => {
        event.preventDefault();
        if (busy || !consent || !question.trim()) return;
        setBusy(true); setError(""); setAnswer(null);
        try {
          const { data } = await apiClient.post<Answer>("/study-tools/ask", { question: question.trim(), shareNoteContext: consent });
          setAnswer(data);
        } catch (failure) { setError(apiError(failure)); } finally { setBusy(false); }
      }}>
        <label htmlFor="assistant-question" className="block text-sm font-medium">Your question</label>
        <textarea id="assistant-question" value={question} onChange={(event) => setQuestion(event.target.value)}
          placeholder="What is the difference between first and second normal form?" maxLength={500}
          rows={4} required className="w-full rounded-xl border bg-background p-3" />
        <label className="flex items-start gap-3 text-sm text-muted-foreground">
          <input type="checkbox" className="mt-1" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
          <span>Allow MindFlow to send relevant excerpts from my notes and my question to the configured AI provider. Free-tier services may use submitted content to improve their services; do not include sensitive information.</span>
        </label>
        <Button type="submit" disabled={busy || !consent || !question.trim()}>{busy ? "Searching notes and generating…" : "Ask your notes"}</Button>
      </form>
      {error && <p role="alert" className="rounded-xl border p-4 text-sm text-destructive">{error}</p>}
      {answer && <section className="space-y-4 rounded-2xl border bg-card p-5" aria-label="Study assistant answer">
        <h2 className="text-xl font-semibold">Answer</h2>
        <p className="whitespace-pre-wrap break-words leading-relaxed">{answer.answer}</p>
        {answer.sources.length ? <>
          <h3 className="font-semibold">Supporting excerpts</h3>
          {answer.sources.map((source) => <details key={source.id} className="rounded-xl border p-3">
            <summary className="cursor-pointer break-words font-medium">[{source.id}] {source.title}</summary>
            <p className="mt-3 whitespace-pre-wrap break-words text-sm text-muted-foreground">{source.excerpt}</p>
            <Link to={`/notes?note=${source.noteId}`} className="mt-3 inline-block text-sm font-semibold text-brand">Open study note</Link>
          </details>)}
          <p className="text-xs text-muted-foreground">AI answers may be imperfect; check the linked excerpts when accuracy matters.</p>
        </> : <Link to="/notes" className="text-sm font-semibold text-brand">Open study notes</Link>}
      </section>}
      {!answer && !busy && <p className="text-sm text-muted-foreground">No notes yet? <Link to="/notes" className="font-semibold text-brand">Generate a study note</Link> first.</p>}
    </div>
  );
}
