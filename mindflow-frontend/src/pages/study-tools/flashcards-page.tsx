import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { apiClient, apiError } from "@/services/api-client";
import { ArrowLeft, ArrowRight, Layers, RotateCcw } from "lucide-react";

type Card = { front: string; back: string };
type Deck = { id: number; topic: string; title: string; cards: Card[]; createdAt: string };

export default function FlashcardsPage() {
  const [decks, setDecks] = useState<Deck[]>([]);
  const [active, setActive] = useState<Deck | null>(null);
  const [topic, setTopic] = useState("");
  const [count, setCount] = useState(8);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [mastered, setMastered] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    apiClient.get<Deck[]>("/study-tools/flashcards", { signal: controller.signal })
      .then(({ data }) => { if (!controller.signal.aborted) setDecks(data); })
      .catch((failure: unknown) => { if (!controller.signal.aborted) setError(apiError(failure)); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [revision]);

  function choose(deck: Deck) {
    setActive(deck); setIndex(0); setRevealed(false); setMastered([]);
  }
  function move(to: number) {
    setIndex(to); setRevealed(false);
  }
  const card = active?.cards[index];
  const panel = "min-w-0 rounded-2xl border bg-card p-5";
  return (
    <div className="space-y-6">
      <header><h1 className="text-3xl font-bold">Flashcards</h1>
        <p className="mt-2 text-muted-foreground">Practice active recall with AI-generated question and answer decks.</p></header>
      <form className={panel + " space-y-4"} onSubmit={async (event) => {
        event.preventDefault();
        if (busy || loading || !topic.trim()) return;
        setError(""); setBusy(true);
        try {
          const { data } = await apiClient.post<Deck>("/study-tools/flashcards", { topic: topic.trim(), count });
          setDecks((previous) => [data, ...previous]); choose(data); setTopic("");
        } catch (failure) { setError(apiError(failure)); } finally { setBusy(false); }
      }}>
        <h2 className="text-lg font-semibold">Create a deck</h2>
        <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
          <div><label htmlFor="flashcard-topic" className="mb-1 block text-sm font-medium">Topic</label>
            <input id="flashcard-topic" value={topic} onChange={(e) => setTopic(e.target.value)} required maxLength={500}
              placeholder="e.g. Database normalization" className="w-full rounded-xl border bg-background px-3 py-2" /></div>
          <div><label htmlFor="flashcard-count" className="mb-1 block text-sm font-medium">Cards</label>
            <select id="flashcard-count" value={count} onChange={(e) => setCount(Number(e.target.value))} className="w-full rounded-xl border bg-background px-3 py-2">
              {[5, 8, 10, 12].map((n) => <option key={n} value={n}>{n}</option>)}
            </select></div>
        </div>
        <Button type="submit" disabled={busy || loading || !topic.trim()}>{busy ? "Generating…" : "Generate flashcards"}</Button>
      </form>
      {error && <div role="alert" className={panel + " text-sm text-destructive"}>{error} <Button variant="ghost" size="sm" onClick={() => { setError(""); setRevision((v) => v + 1); }}>Refresh library</Button></div>}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <section className={panel + " space-y-3"}>
          <h2 className="text-lg font-semibold">Your decks ({decks.length})</h2>
          {loading ? <p role="status">Loading decks…</p> : !decks.length ? <p className="text-sm text-muted-foreground">Generate your first deck to start reviewing.</p> : decks.map((deck) =>
            <div key={deck.id} className="flex items-start gap-2 rounded-xl border p-3">
              <button type="button" className="min-w-0 flex-1 text-left hover:text-brand" aria-pressed={active?.id === deck.id} onClick={() => choose(deck)}>
                <p className="break-words font-medium">{deck.title}</p><p className="text-sm text-muted-foreground">{deck.cards.length} cards</p>
              </button>
              <Button size="sm" variant="ghost" disabled={busy} onClick={async () => {
                if (!window.confirm("Delete this flashcard deck?")) return;
                setBusy(true); setError("");
                try {
                  await apiClient.delete(`/study-tools/flashcards/${deck.id}`);
                  setDecks((previous) => previous.filter((item) => item.id !== deck.id));
                  if (active?.id === deck.id) setActive(null);
                } catch (failure) { setError(apiError(failure)); } finally { setBusy(false); }
              }} aria-label={`Delete ${deck.title}`}>Delete</Button>
            </div>)}
        </section>
        <section className={panel + " space-y-4"} aria-label="Flashcard review">
          {active && card ? <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold break-words">{active.title}</h2>
              <p className="text-sm text-muted-foreground">{index + 1} / {active.cards.length} · {mastered.length} known</p>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted" aria-label={`${mastered.length} of ${active.cards.length} known`}>
              <div className="h-full bg-brand" style={{ width: `${mastered.length / active.cards.length * 100}%` }} />
            </div>
            <button type="button" onClick={() => setRevealed((value) => !value)} className="min-h-56 w-full rounded-2xl border bg-muted/30 p-6 text-center hover:border-brand" aria-label={revealed ? "Show question" : "Reveal answer"}>
              <span className="text-xs uppercase tracking-widest text-muted-foreground">{revealed ? "Answer" : "Question"}</span>
              <p className="mt-4 whitespace-pre-wrap break-words text-lg font-semibold">{revealed ? card.back : card.front}</p>
              <p className="mt-4 text-sm text-brand">{revealed ? "Show question" : "Reveal answer"}</p>
            </button>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Button variant="outline" disabled={index === 0} onClick={() => move(index - 1)}><ArrowLeft className="size-4" /> Previous</Button>
              <Button variant="outline" disabled={index + 1 === active.cards.length} onClick={() => move(index + 1)}>Next <ArrowRight className="size-4" /></Button>
            </div>
            {revealed && <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => { setMastered((old) => old.filter((i) => i !== index)); if (index + 1 < active.cards.length) move(index + 1); }}>Review again</Button>
              <Button onClick={() => { setMastered((old) => old.includes(index) ? old : [...old, index]); if (index + 1 < active.cards.length) move(index + 1); }}>I knew it</Button>
            </div>}
            <Button variant="ghost" onClick={() => choose(active)}><RotateCcw className="size-4" /> Restart review</Button>
            {mastered.length === active.cards.length && <p role="status" className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">All cards marked known. Great work!</p>}
            <p className="text-xs text-muted-foreground">Review progress applies to this session. Your deck is saved to your account.</p>
          </> : <div className="grid min-h-56 place-items-center text-center text-muted-foreground"><div><Layers className="mx-auto mb-3 size-8" /><p>Select or generate a deck to begin.</p></div></div>}
        </section>
      </div>
    </div>
  );
}
