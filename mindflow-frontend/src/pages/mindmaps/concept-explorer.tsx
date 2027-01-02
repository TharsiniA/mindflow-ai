import { useEffect, useRef, useState } from "react";
import { BookOpen, Plus, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiClient, apiError } from "@/services/api-client";

export type ChildConcept = { label: string; relationship: string };
type Expansion = { explanation: string; example: string; children: ChildConcept[] };

type Props = {
  mapId: string;
  nodeId?: number;
  label: string;
  version: number;
  dirty: boolean;
  disabled: boolean;
  onAdd: (children: ChildConcept[]) => void;
};

export default function ConceptExplorer({ mapId, nodeId, label, version, dirty, disabled, onAdd }: Props) {
  const [result, setResult] = useState<Expansion | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [chosen, setChosen] = useState<Set<string>>(new Set());
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  async function explore() {
    if (!nodeId || dirty || disabled || busy) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setError("");
    try {
      const { data } = await apiClient.post<Expansion>(
        `/ai/mindmaps/${mapId}/nodes/${nodeId}/expand`,
        { expectedVersion: version }, { signal: controller.signal },
      );
      if (controller.signal.aborted) return;
      setResult(data);
      setChosen(new Set(data.children.map((child) => child.label)));
    } catch (cause) {
      if (!controller.signal.aborted) setError(apiError(cause));
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  return (
    <section aria-label="Concept explorer" className="rounded-2xl border border-border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm font-medium text-brand"><BookOpen className="size-4" /> Concept explorer</p>
          <h2 className="mt-1 break-words text-xl font-semibold">{label}</h2>
        </div>
        <Button disabled={!nodeId || dirty || disabled || busy} onClick={() => void explore()}>
          <Sparkles className="size-4" /> {busy ? "Exploring…" : result ? "Explore again" : "Explore concept"}
        </Button>
      </div>
      {dirty || !nodeId ? <p className="mt-3 text-sm text-muted-foreground">Save your graph to explore this concept with AI.</p> : !result && !busy && <p className="mt-3 text-sm text-muted-foreground">Get a concise explanation, a worked example and related concepts to add to your map.</p>}
      {busy && <div className="mt-4 flex items-center gap-3"><p role="status" className="text-sm text-muted-foreground">Generating concept details…</p><Button variant="outline" size="sm" onClick={() => { request.current?.abort(); setBusy(false); }}>Cancel</Button></div>}
      {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
      {result && (
        <div className="mt-5 space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-border p-4"><h3 className="font-semibold">Explanation</h3><p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-muted-foreground">{result.explanation}</p></div>
            <div className="rounded-xl border border-border bg-muted/30 p-4"><h3 className="font-semibold">Practical example</h3><p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-muted-foreground">{result.example}</p></div>
          </div>
          <h3 className="font-semibold">Suggested branches</h3>
          {result.children.length ? (
            <>
              <div className="grid gap-2 sm:grid-cols-2">
                {result.children.map((child) => (
                  <label key={child.label} className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-3">
                    <input type="checkbox" className="mt-1 size-4 accent-brand" checked={chosen.has(child.label)} onChange={(e) => setChosen((previous) => { const next = new Set(previous); if (e.target.checked) next.add(child.label); else next.delete(child.label); return next; })} />
                    <span className="min-w-0 break-words"><span className="block text-sm font-medium">{child.label}</span><span className="text-xs text-muted-foreground">{child.relationship}</span></span>
                  </label>
                ))}
              </div>
              <Button disabled={dirty || disabled || busy || !chosen.size} onClick={() => onAdd(result.children.filter((child) => chosen.has(child.label)))}><Plus className="size-4" /> Add {chosen.size} selected concepts</Button>
            </>
          ) : <p className="text-sm text-muted-foreground">No additional concepts suggested for this branch.</p>}
          <p className="text-xs text-muted-foreground">AI explanations can be inaccurate. Verify them against your course material.</p>
        </div>
      )}
    </section>
  );
}
