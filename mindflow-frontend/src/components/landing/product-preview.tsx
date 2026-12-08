
import { useCallback, useState } from "react"

import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  useReactFlow,
  type Node,
  type Edge,
  type NodeProps,
} from "@xyflow/react"

import {
  Network,
  Sparkles,
  BookOpen,
  BrainCircuit,
  LayoutDashboard,
  NotebookPen,
  ChartNoAxesCombined,
  RotateCcw,
  MousePointer2,
  CheckCircle2,
} from "lucide-react"

import { Button } from "@/components/ui/button"

import { cn } from "@/lib/utils"

import "@xyflow/react/dist/style.css"

type DemoNodeData = {
  label: string
  description: string
  color: string
  central?: boolean
}

type DemoNode = Node<DemoNodeData, "demo">

const initialNodes: DemoNode[] = [
  {
    id: "ai",
    type: "demo",
    position: { x: 300, y: 200 },
    data: {
      label: "Artificial Intelligence",
      description:
        "Explore intelligent systems, algorithms, and technologies that enable machines to perform tasks requiring human intelligence.",
      color: "#7c3aed",
      central: true,
    },
  },
  {
    id: "ml",
    type: "demo",
    position: { x: 0, y: 20 },
    data: {
      label: "Machine Learning",
      description:
        "Algorithms that learn patterns from data to make predictions and decisions.",
      color: "#4f46e5",
    },
  },
  {
    id: "dl",
    type: "demo",
    position: { x: 610, y: 20 },
    data: {
      label: "Deep Learning",
      description:
        "A branch of machine learning that uses multi-layer neural networks to learn complex representations.",
      color: "#9333ea",
    },
  },
  {
    id: "nlp",
    type: "demo",
    position: { x: 0, y: 390 },
    data: {
      label: "Natural Language",
      description:
        "Techniques that enable computers to understand, process, and generate human language.",
      color: "#0369a1",
    },
  },
  {
    id: "cv",
    type: "demo",
    position: { x: 610, y: 390 },
    data: {
      label: "Computer Vision",
      description:
        "Methods that enable computers to interpret images, videos, and visual information.",
      color: "#047857",
    },
  },
]

const initialEdges: Edge[] = [
  {
    id: "ai-ml",
    source: "ai",
    target: "ml",
    animated: true,
  },
  {
    id: "ai-dl",
    source: "ai",
    target: "dl",
    animated: true,
  },
  {
    id: "ai-nlp",
    source: "ai",
    target: "nlp",
    animated: true,
  },
  {
    id: "ai-cv",
    source: "ai",
    target: "cv",
    animated: true,
  },
]

const sidebarItems = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Mind Maps", icon: Network },
  { label: "Study Notes", icon: NotebookPen },
  { label: "Quizzes", icon: BrainCircuit },
  { label: "Progress", icon: ChartNoAxesCombined },
]

import { Handle, Position } from "@xyflow/react"

function MindMapDemoNode({
  data,
  selected,
}: NodeProps<DemoNode>) {
  return (
    <div
      style={{ backgroundColor: data.color }}
      className={cn(
        "relative flex min-w-[180px] items-center justify-center gap-2 rounded-2xl border border-white/20 px-5 py-4 text-sm font-semibold text-white shadow-lg transition-shadow",
        data.central && "min-w-[230px] py-6 text-base",
        selected && "ring-4 ring-violet-400/60"
      )}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!opacity-0"
        isConnectable={false}
      />

      {data.central ? (
        <Sparkles className="size-5 shrink-0" />
      ) : (
        <Network className="size-4 shrink-0" />
      )}

      <span>{data.label}</span>

      <Handle
        type="source"
        position={Position.Bottom}
        className="!opacity-0"
        isConnectable={false}
      />
    </div>
  )
}

const nodeTypes = {
  demo: MindMapDemoNode,
}

function DemoCanvas() {

  const [nodes, setNodes, onNodesChange] =
    useNodesState(initialNodes)

  const [edges, setEdges, onEdgesChange] =
    useEdgesState(initialEdges)

  const [selectedNode, setSelectedNode] =
    useState<DemoNodeData>(initialNodes[0].data)

  const { fitView } = useReactFlow()

  const resetDemo = useCallback(() => {
    setNodes(initialNodes.map((node) => ({ ...node })))
    setEdges(initialEdges.map((edge) => ({ ...edge })))
    setSelectedNode(initialNodes[0].data)

    requestAnimationFrame(() => {
      void fitView({
        padding: 0.2,
        duration: 500,
      })
    })
  }, [setNodes, setEdges, fitView])

  return (
    <div className="min-w-0 flex-1">

      {/* Workspace toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-4 sm:px-6">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Network className="size-4 text-brand" />

            <h3 className="text-sm font-semibold sm:text-base">
              Artificial Intelligence
            </h3>
          </div>

          <p className="mt-1 text-xs text-muted-foreground">
            Interactive mind map demonstration
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={resetDemo}
          className="gap-2 rounded-lg"
        >
          <RotateCcw className="size-3.5" />
          Reset demo
        </Button>
      </div>

      {/* Interactive canvas */}
      <div className="relative h-[340px] bg-background sm:h-[420px] lg:h-[460px]">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onNodeClick={(_, node) =>
            setSelectedNode(node.data)
          }
          fitView
          fitViewOptions={{ padding: 0.2 }}
          minZoom={0.2}
          maxZoom={2}
          nodesDraggable
          nodesConnectable={false}
          elementsSelectable
          deleteKeyCode={null}
          zoomOnScroll={false}
          zoomOnPinch
          panOnDrag
          preventScrolling={false}
          defaultEdgeOptions={{
            type: "smoothstep",
            style: {
              stroke: "#8b5cf6",
              strokeWidth: 2,
            },
          }}
        >
          <Background
            variant={BackgroundVariant.Dots}
            gap={22}
            size={1.2}
          />

          <Controls showInteractive={false} />

          <MiniMap
            pannable
            zoomable
            nodeColor={(node) =>
              String(node.data.color ?? "#7c3aed")
            }
            className="!hidden !rounded-xl !border !border-border sm:!block"
          />
        </ReactFlow>
      </div>

      {/* Selected concept details */}
      <div
        aria-live="polite"
        className="border-t border-border bg-card px-4 py-5 sm:px-6"
      >
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
            <BookOpen className="size-5" />
          </div>

          <div>
            <h4 className="font-semibold">
              {selectedNode.label}
            </h4>

            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              {selectedNode.description}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export function ProductPreview() {
  return (
   <section
        id="live-demo"
        aria-label="Interactive product demonstration"
        className="relative mx-auto max-w-7xl scroll-mt-24 px-4 pb-24 sm:px-6 lg:px-8 lg:pb-32"
    >
      {/* Ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-20 top-0 -z-10 h-96 rounded-full bg-violet-500/15 blur-[100px]"
      />

      <div className="shadow-soft overflow-hidden rounded-2xl border border-border bg-card sm:rounded-3xl">

        {/* Browser-style header */}
        <div className="flex items-center justify-between gap-3 border-b border-border bg-muted/40 px-4 py-4 sm:px-6">
          <div
            aria-hidden="true"
            className="flex items-center gap-1.5"
          >
            <span className="size-2.5 rounded-full bg-red-400" />
            <span className="size-2.5 rounded-full bg-amber-400" />
            <span className="size-2.5 rounded-full bg-emerald-400" />
          </div>

          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground sm:text-sm">
            <Sparkles className="size-3.5 text-brand" />
            MindFlow AI Workspace
          </div>

          <span className="rounded-full border border-brand/20 bg-brand/10 px-2.5 py-1 text-[10px] font-semibold text-brand">
            Live demo
          </span>
        </div>

        <div className="flex">

          {/* Illustrative sidebar */}
          <aside className="hidden w-52 shrink-0 flex-col border-r border-border bg-sidebar p-4 lg:flex">
            <div className="mb-8 flex items-center gap-2 px-2">
              <div className="brand-gradient flex size-9 items-center justify-center rounded-xl">
                <Network className="size-5" />
              </div>

              <span className="text-sm font-bold">
                Workspace
              </span>
            </div>

            <p className="mb-3 px-3 text-[10px] font-semibold tracking-widest text-muted-foreground uppercase">
              Learning tools
            </p>

            <div className="space-y-1.5">
              {sidebarItems.map((item) => (
                <div
                  key={item.label}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium",
                    item.label === "Mind Maps"
                      ? "bg-sidebar-accent text-sidebar-accent-foreground"
                      : "text-muted-foreground"
                  )}
                >
                  <item.icon className="size-4" />

                  {item.label}
                </div>
              ))}
            </div>

            <div className="mt-auto rounded-xl border border-brand/15 bg-brand/5 p-4">
              <Sparkles className="mb-3 size-5 text-brand" />

              <p className="text-xs font-semibold">
                Powered by AI
              </p>

              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                Connect ideas and discover new ways to learn.
              </p>
            </div>
          </aside>

          <ReactFlowProvider>
            <DemoCanvas />
          </ReactFlowProvider>
        </div>
      </div>

      {/* Demo instructions */}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-xs text-muted-foreground sm:text-sm">
        <span className="flex items-center gap-2">
          <MousePointer2 className="size-4 text-brand" />
          Drag nodes to explore
        </span>

        <span className="flex items-center gap-2">
          <BookOpen className="size-4 text-brand" />
          Select a concept to learn more
        </span>

        <span className="flex items-center gap-2">
          <CheckCircle2 className="size-4 text-success" />
          Interactive sample data
        </span>
      </div>
    </section>
  )
}
