import NodeLearningPanel from "./node-learning-panel";
import ConceptExplorer, { type ChildConcept } from "./concept-explorer";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  useNodesInitialized,
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  Handle,
  Position,
  useNodesState,
  useEdgesState,
  type NodeProps,
  type Edge,
  type Connection,
} from "@xyflow/react";
import axios from "axios";
import {
  Sparkles,
  Network,
  Maximize2,
  Minimize2,
  Scan,
  LayoutGrid,
  Plus,
  Save,
  RotateCcw,
  Download,
} from "lucide-react";
import { apiClient, apiError } from "@/services/api-client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  branchChildren, hiddenBranchNodes,
  computeClientMindMapLayout,
  decorateFlowGraph,
  exportMindMapPng,
  type MindMapFlowNode,
  type RawGraphEdge,
  type RawGraphNode,
} from "./mindmap-graph-utils";
import "@xyflow/react/dist/style.css";

type Graph = {
  id: number;
  title: string;
  version: number;
  nodes: RawGraphNode[];
  edges: RawGraphEdge[];
};

function MindMapNodeCard({ data, selected }: NodeProps<MindMapFlowNode>) {
  const isRoot = Boolean(data.isRoot);
  const depth = data.depth ?? 1;
  const accent = data.accent ?? "#7c3aed";

  const handleClass =
    "!size-2.5 !border-2 !border-background !bg-brand/80 !opacity-60 hover:!opacity-100";

  return (
    <div
      style={
        isRoot
          ? {
              background: "linear-gradient(135deg, #7c3aed 0%, #4f46e5 100%)",
            }
          : {
              borderLeftColor: accent,
              borderLeftWidth: depth === 1 ? "4px" : "3px",
            }
      }
      className={cn(
        "relative flex min-w-[140px] max-w-[230px] items-center gap-2 rounded-xl border px-3.5 py-2.5 text-left shadow-sm transition-shadow select-none",
        isRoot
          ? "min-w-[175px] max-w-[250px] border-white/25 px-4 py-3 text-white shadow-md"
          : depth === 1
            ? "border-border bg-card text-card-foreground font-semibold"
            : "border-border/80 bg-card/95 text-card-foreground text-sm",
        selected &&
          (isRoot
            ? "ring-4 ring-violet-400/50 shadow-lg"
            : "ring-2 ring-brand shadow-md"),
      )}
    >
      <Handle
        type="target"
        position={Position.Left}
        id="tl"
        className={handleClass}
      />
      <Handle
        type="source"
        position={Position.Left}
        id="sl"
        className={handleClass}
      />

      {isRoot ? (
        <Sparkles className="size-4 shrink-0 text-white/90" aria-hidden="true" />
      ) : depth === 1 ? (
        <Network
          className="size-3.5 shrink-0"
          style={{ color: accent }}
          aria-hidden="true"
        />
      ) : (
        <span
          className="size-2 shrink-0 rounded-full"
          style={{ backgroundColor: accent }}
          aria-hidden="true"
        />
      )}

      <span className="break-words leading-snug">{data.label}</span>

      <Handle
        type="target"
        position={Position.Right}
        id="tr"
        className={handleClass}
      />
      <Handle
        type="source"
        position={Position.Right}
        id="sr"
        className={handleClass}
      />
    </div>
  );
}

const nodeTypes = {
  mindmap: MindMapNodeCard,
};

function ViewportAutoFitter({
  fitToken,
  containerRef,
}: {
  fitToken: number;
  containerRef: React.RefObject<HTMLDivElement | null>;
}) {
  const { fitView } = useReactFlow();
  const nodesInitialized = useNodesInitialized();
  const lastFittedToken = useRef(-1);

  const runFit = useCallback(
    (duration = 220) => {
      const compact = window.innerWidth < 640;
      requestAnimationFrame(() => {
        void fitView({
          padding: compact ? 0.12 : 0.18,
          duration,
          maxZoom: 1.25,
        });
      });
    },
    [fitView],
  );

  useEffect(() => {
    if (!nodesInitialized || lastFittedToken.current === fitToken) return;
    lastFittedToken.current = fitToken;
    runFit(220);
  }, [nodesInitialized, fitToken, runFit]);

  useEffect(() => {
    const element = containerRef.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    let frame = 0;
    let first = true;
    const observer = new ResizeObserver(() => {
      if (first) {
        first = false;
        return;
      }
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (nodesInitialized) runFit(180);
      });
    });
    observer.observe(element);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [containerRef, nodesInitialized, runFit]);

  return null;
}

export default function MindMapEditor() {
  const { id } = useParams();
  return (
    <ReactFlowProvider key={id}>
      <Editor id={id || ""} />
    </ReactFlowProvider>
  );
}

function Editor({ id }: { id: string }) {
  const [nodes, setNodes, onNodesChange] = useNodesState<MindMapFlowNode>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [graph, setGraph] = useState<Graph | null>(null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [conflict, setConflict] = useState(false);
  const [selected, setSelected] = useState("");
  const [selectedEdge, setSelectedEdge] = useState("");
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [focusId, setFocusId] = useState("");
  const children = useMemo(() => branchChildren(nodes, edges), [nodes, edges]);
  const hidden = useMemo(() => {
    const result = hiddenBranchNodes(children, collapsed);
    if (focusId && children.has(focusId)) {
      const subtree = hiddenBranchNodes(children, new Set([focusId]));
      subtree.add(focusId);
      for (const id of children.keys()) if (!subtree.has(id)) result.add(id);
    }
    return result;
  }, [children, collapsed, focusId]);
  const viewNodes = useMemo(() => nodes.map((n) => ({ ...n, hidden: hidden.has(n.id) })), [nodes, hidden]);
  const viewEdges = useMemo(() => edges.map((e) => ({ ...e, hidden: hidden.has(e.source) || hidden.has(e.target) })), [edges, hidden]);
  const [fitToken, setFitToken] = useState(0);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const [isCssFullscreen, setIsCssFullscreen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const { screenToFlowPosition, fitView } = useReactFlow();

  const isFullscreen = isNativeFullscreen || isCssFullscreen;

  const toDecoratedGraph = useCallback((g: Graph) => {
    const rawNodes: MindMapFlowNode[] = g.nodes.map((n) => ({
      id: String(n.id),
      type: "mindmap",
      position: { x: n.positionX, y: n.positionY },
      data: { label: n.label, dbId: n.id },
    }));
    const rawEdges: Edge[] = g.edges.map((e) => ({
      id: String(e.id),
      source: String(e.sourceNodeId),
      target: String(e.targetNodeId),
      label: e.label,
    }));
    return decorateFlowGraph(rawNodes, rawEdges);
  }, []);

  const apply = useCallback(
    (g: Graph, refit = false) => {
      const styled = toDecoratedGraph(g);
      setGraph(g);
      setNodes(styled.nodes);
      setEdges(styled.edges);
      setDirty(false);
      setSelected("");
      setSelectedEdge("");
      setConflict(false);
      setCollapsed(new Set());
      setFocusId("");
      if (refit) {
        setFitToken((t) => t + 1);
      }
    },
    [toDecoratedGraph, setNodes, setEdges],
  );

  useEffect(() => {
    let active = true;
    apiClient
      .get<Graph>(`/mindmaps/${id}`)
      .then(({ data: g }) => {
        if (!active) return;
        const styled = toDecoratedGraph(g);
        setGraph(g);
        setNodes(styled.nodes);
        setEdges(styled.edges);
        setFitToken((t) => t + 1);
      })
      .catch((e) => {
        if (active) setError(apiError(e));
      });
    return () => {
      active = false;
    };
  }, [id, toDecoratedGraph, setNodes, setEdges]);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsNativeFullscreen(Boolean(document.fullscreenElement));
      setFitToken((t) => t + 1);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && isCssFullscreen) {
        setIsCssFullscreen(false);
        setFitToken((t) => t + 1);
      }
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isCssFullscreen]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function change() {
    setDirty(true);
    setNotice("");
  }

  function connect(c: Connection) {
    if (
      c.source === c.target ||
      edges.some((e) => e.source === c.source && e.target === c.target) ||
      edges.length >= 500
    ) {
      return;
    }
    setEdges((es) => decorateFlowGraph(nodes, [...es, { ...c, id: crypto.randomUUID(), label: "" }]).edges);
    change();
  }

  async function save() {
    if (!graph || busy) return;
    if (nodes.some((n) => !n.data.label.trim())) {
      setError("Node labels cannot be empty.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const { data } = await apiClient.put<Graph>(`/mindmaps/${id}/graph`, {
        expectedVersion: graph.version,
        nodes: nodes.map((n) => ({
          clientId: n.id,
          id: n.data.dbId ?? null,
          label: n.data.label.trim(),
          positionX: n.position.x,
          positionY: n.position.y,
        })),
        edges: edges.map((e) => ({
          source: e.source,
          target: e.target,
          label: String(e.label ?? ""),
        })),
      });
      const previousNode = nodes.find((n) => n.id === selected);
      const savedNode =
        previousNode &&
        data.nodes.find((n) =>
          previousNode.data.dbId != null
            ? n.id === previousNode.data.dbId
            : n.label === previousNode.data.label.trim() &&
              n.positionX === previousNode.position.x &&
              n.positionY === previousNode.position.y,
        );
      apply(data, false);
      if (savedNode) setSelected(String(savedNode.id));
      setNotice("Graph saved successfully.");
    } catch (e) {
      if (axios.isAxiosError(e) && e.response?.status === 409) {
        setConflict(true);
        setError(
          "Version conflict. Your changes are preserved. Reload the latest graph to continue.",
        );
      } else {
        setError(apiError(e));
      }
    } finally {
      setBusy(false);
    }
  }

  async function reload() {
    if (dirty && !window.confirm("Discard unsaved changes?")) return;
    setBusy(true);
    try {
      apply((await apiClient.get<Graph>(`/mindmaps/${id}`)).data, true);
      setError("");
    } catch (e) {
      setError(apiError(e));
    } finally {
      setBusy(false);
    }
  }

  function handleAutoLayout() {
    if (busy || !nodes.length) return;
    const laidOut = computeClientMindMapLayout(nodes, edges);
    const styled = decorateFlowGraph(laidOut, edges);
    setNodes(styled.nodes);
    setEdges(styled.edges);
    setFitToken((t) => t + 1);
    change();
  }

  function toggleBranch() {
    if (!selected || !children.get(selected)?.length) return;
    setCollapsed((previous) => {
      const next = new Set(previous);
      if (next.has(selected)) next.delete(selected); else next.add(selected);
      return next;
    });
    setFitToken((t) => t + 1);
  }

  function addConcepts(suggestions: ChildConcept[]) {
    if (!selected || busy || dirty || conflict) return;
    const labels = new Set(nodes.map((n) => n.data.label.trim().toLowerCase().replace(/\s+/g, " ")));
    const additions: MindMapFlowNode[] = [];
    const links: Edge[] = [];
    for (const child of suggestions) {
      const key = child.label.trim().toLowerCase().replace(/\s+/g, " ");
      if (!key || labels.has(key) || nodes.length + additions.length >= 200 || edges.length + links.length >= 500) continue;
      labels.add(key);
      const id = crypto.randomUUID();
      additions.push({ id, type: "mindmap", position: { x: 1, y: 1 }, data: { label: child.label } });
      links.push({ id: crypto.randomUUID(), source: selected, target: id, label: child.relationship });
    }
    if (!additions.length) { setError("No new concepts can be added to this graph."); return; }
    const allEdges = [...edges, ...links];
    const laidOut = computeClientMindMapLayout([...nodes, ...additions], allEdges);
    const styled = decorateFlowGraph(laidOut, allEdges);
    setNodes(styled.nodes);
    setEdges(styled.edges);
    setCollapsed(new Set());
    setFocusId("");
    setFitToken((t) => t + 1);
    change();
    setError("");
    setNotice(`Added ${additions.length} concepts. Save graph to keep your new branches.`);
  }

  function handleFitView() {
    const compact = window.innerWidth < 640;
    void fitView({
      padding: compact ? 0.12 : 0.18,
      duration: 250,
      maxZoom: 1.25,
    });
  }

  function toggleFullscreen() {
    if (isFullscreen) {
      if (document.fullscreenElement) {
        void document
          .exitFullscreen()
          .catch(() => {})
          .finally(() => {
            setIsNativeFullscreen(false);
            setFitToken((t) => t + 1);
          });
      }
      setIsCssFullscreen(false);
      setFitToken((t) => t + 1);
      return;
    }

    const request = panel.current?.requestFullscreen?.();
    if (request) {
      void request.catch(() => {
        setIsCssFullscreen(true);
        setFitToken((t) => t + 1);
      });
    } else {
      setIsCssFullscreen(true);
      setFitToken((t) => t + 1);
    }
  }

  function handleExportImage() {
    const isDark = document.documentElement.classList.contains("dark");
    exportMindMapPng(nodes, edges, id, isDark);
  }

  const node = nodes.find((n) => n.id === selected);
  const edge = edges.find((e) => e.id === selectedEdge);

  return (
    <main className="min-w-0 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to="/mindmaps"
          className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
          onClick={(e) => {
            if (dirty && !window.confirm("Discard unsaved changes?")) {
              e.preventDefault();
            }
          }}
        >
          ← Mind Maps
        </Link>
        {graph && (
          <span className="text-xs font-medium text-muted-foreground sm:text-sm">
            {dirty ? "Unsaved changes" : "Saved"} · Version {graph.version}
          </span>
        )}
      </div>

      <h1 className="text-2xl font-bold tracking-tight break-words sm:text-3xl">
        {graph?.title ?? "Mind Map Editor"}
      </h1>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
        >
          {error}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="rounded-xl border border-brand/25 bg-brand/10 px-4 py-3 text-sm font-medium text-brand"
        >
          {notice}
        </p>
      )}

      {!graph ? (
        <p className="text-sm text-muted-foreground">
          {error ? "Unable to load graph." : "Loading graph…"}
        </p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              disabled={busy || nodes.length >= 200}
              onClick={() => {
                const bounds = panel.current?.getBoundingClientRect();
                if (!bounds) return;
                const position = screenToFlowPosition({
                  x: bounds.left + bounds.width / 2,
                  y: bounds.top + bounds.height / 2,
                });
                const key = crypto.randomUUID();
                const updatedNodes: MindMapFlowNode[] = [
                  ...nodes,
                  {
                    id: key,
                    type: "mindmap",
                    position,
                    data: {
                      label: "New node",
                      depth: 1,
                      accent: "#6366f1",
                      isRoot: false,
                    },
                  },
                ];
                setNodes(updatedNodes);
                setSelected(key);
                setSelectedEdge("");
                change();
              }}
            >
              <Plus className="size-4" />
              Add node
            </Button>
            <Button
              size="sm"
              disabled={busy || !dirty || conflict}
              onClick={() => void save()}
            >
              <Save className="size-4" />
              Save graph
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() => void reload()}
            >
              <RotateCcw className="size-4" />
              Reload graph
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={busy || nodes.length === 0}
              onClick={handleAutoLayout}
            >
              <LayoutGrid className="size-4" />
              Auto-layout
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={handleFitView}
            >
              <Scan className="size-4" />
              Fit view
            </Button>
            <Button size="sm" variant="outline" onClick={handleExportImage}>
              <Download className="size-4" />
              Export PNG
            </Button>
            <Button size="sm" variant="outline" onClick={toggleFullscreen}>
              {isFullscreen ? (
                <Minimize2 className="size-4" />
              ) : (
                <Maximize2 className="size-4" />
              )}
              {isFullscreen ? "Fullscreen active" : "Fullscreen"}
            </Button>
          </div>

          <section aria-label="Mind map navigation" className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card px-3 py-2">
            <label className="flex min-w-0 flex-1 items-center gap-2 text-sm font-medium">
              Concept
              <select aria-label="Concept" className="min-w-0 flex-1 rounded-lg border border-input bg-background px-2 py-1.5" value={selected} onChange={(e) => { setSelected(e.target.value); setSelectedEdge(""); }}>
                <option value="">Select a concept</option>
                {nodes.filter((n) => !hidden.has(n.id)).map((n) => <option key={n.id} value={n.id}>{n.data.label}</option>)}
              </select>
            </label>
            <Button size="sm" variant="outline" disabled={!selected || !children.get(selected)?.length} onClick={toggleBranch}>{collapsed.has(selected) ? "Expand branch" : "Collapse branch"}</Button>
            <Button size="sm" variant="outline" disabled={!selected} onClick={() => { setCollapsed(new Set()); setFocusId(selected); setFitToken((t) => t + 1); }}>Focus branch</Button>
            <Button size="sm" variant="outline" disabled={!collapsed.size && !focusId} onClick={() => { setCollapsed(new Set()); setFocusId(""); setFitToken((t) => t + 1); }}>Show all</Button>
            {selected && <Button size="sm" variant="outline" onClick={() => document.querySelector('[aria-label="Concept explorer"]')?.scrollIntoView({ block: "start", behavior: "smooth" })}>Explore details</Button>}
            <span className="text-xs text-muted-foreground">{nodes.length - hidden.size}/{nodes.length} concepts visible</span>
          </section>

          <div
            ref={panel}
            data-testid="mindmap-canvas-container"
            className={cn(
              "relative touch-none overflow-hidden bg-card shadow-sm",
              isCssFullscreen
                ? "fixed inset-0 z-50 h-[100dvh] w-screen rounded-none border-0"
                : "h-[62dvh] min-h-[380px] w-full rounded-2xl border border-border sm:h-[64vh] lg:h-[68vh]",
            )}
          >
            {isFullscreen && (
              <div className="absolute right-3 top-3 z-50 flex gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  className="shadow-md"
                  onClick={handleFitView}
                >
                  <Scan className="size-4" />
                  Fit view
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  className="shadow-md"
                  onClick={toggleFullscreen}
                >
                  <Minimize2 className="size-4" />
                  Exit fullscreen
                </Button>
              </div>
            )}

            <ReactFlow
              nodes={viewNodes}
              edges={viewEdges}
              nodeTypes={nodeTypes}
              onNodesChange={onNodesChange}
              onNodeDragStop={() => change()}
              onEdgesChange={onEdgesChange}
              onConnect={connect}
              onNodeClick={(_, n) => {
                setSelected(n.id);
                setSelectedEdge("");
              }}
              onEdgeClick={(_, e) => {
                setSelectedEdge(e.id);
                setSelected("");
              }}
              onPaneClick={() => {
                setSelected("");
                setSelectedEdge("");
              }}
              nodesDraggable={!busy}
              nodesConnectable={!busy}
              deleteKeyCode={null}
              fitView
              minZoom={0.15}
              maxZoom={2.5}
              zoomOnPinch
              panOnDrag
              preventScrolling
              fitViewOptions={{ padding: 0.16, maxZoom: 1.25 }}
            >
              <ViewportAutoFitter fitToken={fitToken} containerRef={panel} />
              <Background
                variant={BackgroundVariant.Dots}
                gap={22}
                size={1.2}
              />
              <Controls
                showInteractive={false}
                className="!rounded-xl !border !border-border !shadow-sm"
              />
              <MiniMap
                pannable
                zoomable
                nodeColor={(n) =>
                  String((n.data as MindMapFlowNode["data"])?.accent ?? "#7c3aed")
                }
                className="!hidden !rounded-xl !border !border-border !shadow-sm md:!block"
              />
            </ReactFlow>
          </div>

          {node && (
            <section className="flex flex-wrap items-end gap-3 rounded-2xl border border-border bg-card p-4">
              <label className="flex min-w-0 flex-1 flex-col gap-1.5 text-sm font-medium">
                Node label
                <input
                  className="w-full min-w-[200px] rounded-xl border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  value={node.data.label}
                  maxLength={500}
                  disabled={busy}
                  onChange={(e) => {
                    const label = e.target.value;
                    setNodes((ns) =>
                      ns.map((n) =>
                        n.id === selected
                          ? { ...n, data: { ...n.data, label } }
                          : n,
                      ),
                    );
                    change();
                  }}
                />
              </label>
              <Button
                variant="destructive"
                disabled={busy}
                onClick={() => {
                  const nextNodes = nodes.filter((n) => n.id !== selected);
                  const nextEdges = edges.filter(
                    (e) => e.source !== selected && e.target !== selected,
                  );
                  const styled = decorateFlowGraph(nextNodes, nextEdges);
                  setNodes(styled.nodes);
                  setEdges(styled.edges);
                  setSelected("");
                  change();
                }}
              >
                Delete node
              </Button>
            </section>
          )}

          {node && (
            <ConceptExplorer key={`${id}:${node.id}:${graph.version}:${dirty}`} mapId={id} nodeId={node.data.dbId} label={node.data.label} version={graph.version} dirty={dirty} disabled={busy || conflict} onAdd={addConcepts} />
          )}

          {node && (
            <NodeLearningPanel
              key={`${id}:${node.id}:${dirty}`}
              mindMapId={Number(id)}
              nodeId={node.data.dbId}
              label={node.data.label}
              dirty={dirty}
            />
          )}

          {edge && (
            <section className="flex flex-wrap items-end gap-3 rounded-2xl border border-border bg-card p-4">
              <label className="flex min-w-0 flex-1 flex-col gap-1.5 text-sm font-medium">
                Edge label
                <input
                  className="w-full min-w-[200px] rounded-xl border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  value={String(edge.label ?? "")}
                  maxLength={200}
                  disabled={busy}
                  onChange={(e) => {
                    const label = e.target.value;
                    setEdges((es) =>
                      es.map((x) =>
                        x.id === selectedEdge ? { ...x, label } : x,
                      ),
                    );
                    change();
                  }}
                />
              </label>
              <Button
                variant="destructive"
                disabled={busy}
                onClick={() => {
                  setEdges((es) => es.filter((e) => e.id !== selectedEdge));
                  setSelectedEdge("");
                  change();
                }}
              >
                Delete edge
              </Button>
            </section>
          )}
        </>
      )}
    </main>
  );
}
