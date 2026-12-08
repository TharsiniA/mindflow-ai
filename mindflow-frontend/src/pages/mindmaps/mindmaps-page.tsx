import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { apiClient, apiError } from "@/services/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Network, Sparkles, Search, LoaderCircle } from "lucide-react";
type Summary = {
  id: number;
  title: string;
  description: string;
  updatedAt: string;
};
type Detail = Summary & { nodes: { id: number; label: string }[] };
export default function MindMapsPage() {
  const [maps, setMaps] = useState<Summary[]>([]);
  const [topic, setTopic] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [selected, setSelected] = useState<Detail | null>(null);
  const [pending, setPending] = useState<Summary | null>(null);
  async function load() {
    setLoading(true);
    setError("");
    try {
      setMaps((await apiClient.get<Summary[]>("/mindmaps")).data);
    } catch (e) {
      setError(apiError(e));
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    let active = true;
    apiClient
      .get<Summary[]>("/mindmaps")
      .then((r) => {
        if (active) setMaps(r.data);
      })
      .catch((e) => {
        if (active) setError(apiError(e));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);
  async function generate() {
    if (!topic.trim() || topic.trim().length > 500) {
      setError("Enter a topic between 1 and 500 characters.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const { data } = await apiClient.post<Detail>("/ai/mindmaps/generate", {
        topic: topic.trim(),
      });
      setMaps((old) => [data, ...old.filter((m) => m.id !== data.id)]);
      setSelected(data);
      setTopic("");
      setNotice("Mind map generated successfully.");
    } catch (e) {
      setError(apiError(e));
    } finally {
      setBusy(false);
    }
  }
  async function open(id: number) {
    setBusy(true);
    setError("");
    try {
      setSelected((await apiClient.get<Detail>(`/mindmaps/${id}`)).data);
    } catch (e) {
      setError(apiError(e));
    } finally {
      setBusy(false);
    }
  }
  async function remove() {
    if (!pending) return;
    setBusy(true);
    setError("");
    try {
      await apiClient.delete(`/mindmaps/${pending.id}`);
      setMaps((old) => old.filter((m) => m.id !== pending.id));
      if (selected?.id === pending.id) setSelected(null);
      setPending(null);
      setNotice("Mind map deleted.");
    } catch (e) {
      setError(apiError(e));
    } finally {
      setBusy(false);
    }
  }
  const filtered = maps.filter((m) =>
    `${m.title} ${m.description || ""}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  return (
    <main className="space-y-6 min-w-0">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Mind Maps</h1>
        <p className="text-muted-foreground mt-2">
          Turn complex topics into connected knowledge.
        </p>
      </header>
      <section className="rounded-2xl border bg-card p-5 sm:p-8 space-y-4">
        <div className="flex items-center gap-3">
          <Sparkles className="text-brand" />
          <h2 className="text-xl font-semibold">Generate a mind map</h2>
        </div>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            void generate();
          }}
        >
          <label htmlFor="map-topic" className="text-sm font-medium">
            Topic
          </label>
          <Input
            id="map-topic"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            maxLength={500}
            placeholder="e.g. Computer Networks"
            disabled={busy}
          />
          <p className="text-xs text-muted-foreground">
            {topic.length}/500 characters
          </p>
          <Button type="submit" disabled={busy || loading}>
            {busy ? <LoaderCircle className="animate-spin" /> : <Sparkles />}
            Generate mind map
          </Button>
        </form>
        {busy && (
          <p role="status" className="text-sm">
            Working on your request…
          </p>
        )}
      </section>
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-destructive p-4 text-sm"
        >
          {error}{" "}
          <Button variant="outline" disabled={busy} onClick={() => void load()}>
            Refresh library
          </Button>
        </div>
      )}
      {notice && (
        <p role="status" className="text-sm text-brand">
          {notice}
        </p>
      )}
      <section aria-label="Mind map library" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold">
            Your library ({maps.length})
          </h2>
          <div className="flex items-center gap-2">
            <Search size={16} />
            <Input
              aria-label="Search mind maps"
              placeholder="Search mind maps"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
        {loading ? (
          <p role="status">Loading mind maps…</p>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed p-8 text-center text-muted-foreground">
            {search
              ? "No matching mind maps."
              : "No mind maps yet. Generate your first map above."}
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((m) => (
              <article
                key={m.id}
                className="min-w-0 rounded-2xl border bg-card p-5 space-y-3"
              >
                <Network className="text-brand" />
                <h3 className="font-semibold break-words">{m.title}</h3>
                <p className="text-sm text-muted-foreground line-clamp-3 break-words">
                  {m.description}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    disabled={busy}
                    onClick={() => void open(m.id)}
                  >
                    View
                  </Button>
                  <Button asChild variant="outline">
                    <Link to={`/mindmaps/${m.id}`}>Edit graph</Link>
                  </Button>
                  <Button
                    variant="outline"
                    disabled={busy}
                    onClick={() => setPending(m)}
                  >
                    Delete
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
      {selected && (
        <section className="rounded-2xl border bg-card p-5 space-y-3">
          <div className="flex justify-between gap-3">
            <h2 className="text-xl font-semibold break-words">
              {selected.title}
            </h2>
            <Button variant="outline" onClick={() => setSelected(null)}>
              Close preview
            </Button>
          </div>
          <p className="text-muted-foreground break-words">
            {selected.description}
          </p>
          <div className="flex flex-wrap gap-2">
            {selected.nodes.map((n) => (
              <span
                key={n.id}
                className="rounded-lg border bg-muted px-3 py-2 text-sm break-all"
              >
                {n.label}
              </span>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            Open the editor to customize your graph.
          </p>
        </section>
      )}
      {pending && (
        <section
          role="alertdialog"
          aria-label="Confirm deletion"
          className="rounded-xl border border-destructive bg-card p-5 space-y-3"
        >
          <p>Delete {pending.title}? This cannot be undone.</p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => setPending(null)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={busy}
              onClick={() => void remove()}
            >
              Confirm delete
            </Button>
          </div>
        </section>
      )}
    </main>
  );
}
