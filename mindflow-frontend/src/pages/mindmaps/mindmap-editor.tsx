import NodeLearningPanel from "./node-learning-panel";
import { useEffect, useState, useRef } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  type Node,
  type Edge,
  type Connection,
} from "@xyflow/react";
import axios from "axios";
import { apiClient, apiError } from "@/services/api-client";
import { Button } from "@/components/ui/button";
import "@xyflow/react/dist/style.css";
type Graph = {
  id: number;
  title: string;
  version: number;
  nodes: { id: number; label: string; positionX: number; positionY: number }[];
  edges: {
    id: number;
    sourceNodeId: number;
    targetNodeId: number;
    label: string;
  }[];
};
type MapNode = Node<{ label: string; dbId?: number }>;
export default function MindMapEditor() {
  const { id } = useParams();
  return (
    <ReactFlowProvider key={id}>
      <Editor id={id || ""} />
    </ReactFlowProvider>
  );
}
function Editor({ id }: { id: string }) {
  const [nodes, setNodes, onNodesChange] = useNodesState<MapNode>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [graph, setGraph] = useState<Graph | null>(null);
  const [dirty, setDirty] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [conflict, setConflict] = useState(false);
  const [selected, setSelected] = useState(""),
    [selectedEdge, setSelectedEdge] = useState("");
  const panel = useRef<HTMLDivElement>(null);
  const { screenToFlowPosition } = useReactFlow();
  function apply(g: Graph) {
    setGraph(g);
    setNodes(
      g.nodes.map((n) => ({
        id: String(n.id),
        position: { x: n.positionX, y: n.positionY },
        data: { label: n.label, dbId: n.id },
      })),
    );
    setEdges(
      g.edges.map((e) => ({
        id: String(e.id),
        source: String(e.sourceNodeId),
        target: String(e.targetNodeId),
        label: e.label,
      })),
    );
    setDirty(false);
    setSelected("");
    setSelectedEdge("");
    setConflict(false);
  }
  useEffect(() => {
    let active = true;
    apiClient
      .get<Graph>(`/mindmaps/${id}`)
      .then(({ data: g }) => {
        if (!active) return;
        setGraph(g);
        setNodes(
          g.nodes.map((n) => ({
            id: String(n.id),
            position: { x: n.positionX, y: n.positionY },
            data: { label: n.label, dbId: n.id },
          })),
        );
        setEdges(
          g.edges.map((e) => ({
            id: String(e.id),
            source: String(e.sourceNodeId),
            target: String(e.targetNodeId),
            label: e.label,
          })),
        );
      })
      .catch((e) => {
        if (active) setError(apiError(e));
      });
    return () => {
      active = false;
    };
  }, [id, setNodes, setEdges]);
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
    )
      return;
    setEdges((es) => [...es, { ...c, id: crypto.randomUUID(), label: "" }]);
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
      const savedNode = previousNode && data.nodes.find((n) =>
        previousNode.data.dbId != null
          ? n.id === previousNode.data.dbId
          : n.label === previousNode.data.label.trim() &&
            n.positionX === previousNode.position.x &&
            n.positionY === previousNode.position.y
      );
      apply(data);
      if (savedNode) setSelected(String(savedNode.id));
      setNotice("Graph saved successfully.");
    } catch (e) {
      if (axios.isAxiosError(e) && e.response?.status === 409) {
        setConflict(true);
        setError(
          "Version conflict. Your changes are preserved. Reload the latest graph to continue.",
        );
      } else setError(apiError(e));
    } finally {
      setBusy(false);
    }
  }
  async function reload() {
    if (dirty && !window.confirm("Discard unsaved changes?")) return;
    setBusy(true);
    try {
      apply((await apiClient.get<Graph>(`/mindmaps/${id}`)).data);
      setError("");
    } catch (e) {
      setError(apiError(e));
    } finally {
      setBusy(false);
    }
  }
  function exportImage() {
    const canvas = document.createElement("canvas");
    const minX = Math.min(0, ...nodes.map((n) => n.position.x)) - 40,
      minY = Math.min(0, ...nodes.map((n) => n.position.y)) - 40;
    const w = Math.max(320, ...nodes.map((n) => n.position.x - minX + 200)),
      h = Math.max(200, ...nodes.map((n) => n.position.y - minY + 100));
    const scale = Math.min(1, 4096 / w, 4096 / h);
    canvas.width = Math.ceil(w * scale);
    canvas.height = Math.ceil(h * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.scale(scale, scale);
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(0, 0, w, h);
    ctx.translate(-minX, -minY);
    ctx.strokeStyle = "#64748b";
    ctx.font = "12px sans-serif";
    for (const e of edges) {
      const a = nodes.find((n) => n.id === e.source),
        b = nodes.find((n) => n.id === e.target);
      if (!a || !b) continue;
      ctx.beginPath();
      ctx.moveTo(a.position.x + 80, a.position.y + 25);
      ctx.lineTo(b.position.x + 80, b.position.y + 25);
      ctx.stroke();
      ctx.fillStyle = "#334155";
      ctx.fillText(
        String(e.label ?? ""),
        (a.position.x + b.position.x) / 2 + 80,
        (a.position.y + b.position.y) / 2 + 20,
        160,
      );
    }
    for (const n of nodes) {
      ctx.fillStyle = "#ede9fe";
      ctx.fillRect(n.position.x, n.position.y, 160, 50);
      ctx.fillStyle = "#312e81";
      ctx.fillText(n.data.label, n.position.x + 8, n.position.y + 29, 144);
    }
    const a = document.createElement("a");
    a.download = `mindmap-${id}.png`;
    a.href = canvas.toDataURL("image/png");
    a.click();
  }
  const node = nodes.find((n) => n.id === selected),
    edge = edges.find((e) => e.id === selectedEdge);
  return (
    <main className="min-w-0 space-y-4">
      <Link
        to="/mindmaps"
        onClick={(e) => {
          if (dirty && !window.confirm("Discard unsaved changes?"))
            e.preventDefault();
        }}
      >
        ← Mind Maps
      </Link>
      <h1 className="text-2xl font-bold break-words">
        {graph?.title ?? "Mind Map Editor"}
      </h1>
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      {notice && <p role="status">{notice}</p>}
      {!graph ? (
        <p>{error ? "Unable to load graph." : "Loading graph…"}</p>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            <Button
              disabled={busy || nodes.length >= 200}
              onClick={() => {
                const bounds = panel.current?.getBoundingClientRect();
                if (!bounds) return;
                const position = screenToFlowPosition({
                  x: bounds.left + bounds.width / 2,
                  y: bounds.top + bounds.height / 2,
                });
                const key = crypto.randomUUID();
                setNodes((ns) => [
                  ...ns,
                  {
                    id: key,
                    position,
                    data: { label: "New node" },
                  },
                ]);
                setSelected(key);
                setSelectedEdge("");
                change();
              }}
            >
              Add node
            </Button>
            <Button
              disabled={busy || !dirty || conflict}
              onClick={() => void save()}
            >
              Save graph
            </Button>
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => void reload()}
            >
              Reload graph
            </Button>
            <Button variant="outline" onClick={exportImage}>
              Export PNG
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                const action = document.fullscreenElement
                  ? document.exitFullscreen()
                  : panel.current?.requestFullscreen();
                void action?.catch(() => setError("Fullscreen unavailable."));
              }}
            >
              Fullscreen
            </Button>
            <span className="text-sm self-center">
              {dirty ? "Unsaved changes" : "Saved"} · Version {graph.version}
            </span>
          </div>
          <div
            ref={panel}
            className="relative h-[55vh] min-h-[320px] rounded-xl border bg-card overflow-hidden"
          >
            <ReactFlow
              nodes={nodes}
              edges={edges}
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
              nodesDraggable={!busy}
              nodesConnectable={!busy}
              deleteKeyCode={null}
              fitView
              minZoom={0.05}
              fitViewOptions={{ padding: 0.2 }}
            >
              <Background />
              <Controls />
              <MiniMap pannable zoomable />
            </ReactFlow>
          </div>
          {node && (
            <section className="flex flex-wrap items-end gap-3">
              <label className="flex flex-col gap-1">
                Node label
                <input
                  className="border rounded p-2 bg-background"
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
                  setNodes((ns) => ns.filter((n) => n.id !== selected));
                  setEdges((es) =>
                    es.filter(
                      (e) => e.source !== selected && e.target !== selected,
                    ),
                  );
                  setSelected("");
                  change();
                }}
              >
                Delete node
              </Button>
            </section>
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
            <section className="flex flex-wrap gap-3">
              <label>
                Edge label
                <input
                  className="border rounded p-2 bg-background"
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
