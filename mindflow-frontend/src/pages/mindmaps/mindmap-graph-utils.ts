import { MarkerType, type Edge, type Node } from "@xyflow/react";

export type MindMapNodeData = {
  label: string;
  dbId?: number;
  depth?: number;
  accent?: string;
  isRoot?: boolean;
};

export type MindMapFlowNode = Node<MindMapNodeData, "mindmap">;

export type RawGraphNode = {
  id: number;
  label: string;
  positionX: number;
  positionY: number;
};

export type RawGraphEdge = {
  id: number;
  sourceNodeId: number;
  targetNodeId: number;
  label: string;
};

const BRANCH_PALETTE = [
  "#6366f1", // indigo
  "#0891b2", // cyan
  "#059669", // emerald
  "#d97706", // amber
  "#db2777", // pink/rose
  "#7c3aed", // violet
];

const ROOT_ACCENT = "#7c3aed";

function findRootId(nodes: MindMapFlowNode[], edges: Edge[]): string | null {
  if (!nodes.length) return null;

  const markedRoot = nodes.find((n) => n.data.isRoot);
  if (markedRoot) return markedRoot.id;

  const atOrigin = nodes.find(
    (n) => Math.abs(n.position.x) < 1 && Math.abs(n.position.y) < 1,
  );
  if (atOrigin) return atOrigin.id;

  const degree = new Map<string, number>();
  for (const n of nodes) degree.set(n.id, 0);
  for (const e of edges) {
    degree.set(e.source, (degree.get(e.source) ?? 0) + 1);
    degree.set(e.target, (degree.get(e.target) ?? 0) + 1);
  }

  // Prefer the first node when it is connected, otherwise pick the highest-degree hub.
  const firstDeg = degree.get(nodes[0].id) ?? 0;
  if (firstDeg > 0 || nodes.length === 1) {
    return nodes[0].id;
  }

  let best = nodes[0];
  for (const n of nodes) {
    if ((degree.get(n.id) ?? 0) > (degree.get(best.id) ?? 0)) {
      best = n;
    }
  }
  return best.id;
}

/** A deterministic traversal tree for view-only collapsing, even for manually edited graphs. */
export function branchChildren(nodes: MindMapFlowNode[], edges: Edge[]) {
  const children = new Map(nodes.map((node) => [node.id, [] as string[]]));
  const outgoing = new Map(nodes.map((node) => [node.id, [] as string[]]));
  for (const edge of edges) {
    if (outgoing.has(edge.source) && outgoing.has(edge.target)) outgoing.get(edge.source)!.push(edge.target);
  }
  const root = findRootId(nodes, edges);
  const visited = new Set<string>();
  for (const start of [root, ...nodes.map((node) => node.id)]) {
    if (!start || visited.has(start)) continue;
    visited.add(start);
    const queue = [start];
    for (let i = 0; i < queue.length; i++) {
      for (const child of outgoing.get(queue[i]) ?? []) {
        if (visited.has(child)) continue;
        visited.add(child);
        children.get(queue[i])!.push(child);
        queue.push(child);
      }
    }
  }
  return children;
}

export function hiddenBranchNodes(children: Map<string, string[]>, collapsed: Set<string>) {
  const hidden = new Set<string>();
  for (const root of collapsed) {
    const queue = [...(children.get(root) ?? [])];
    for (let i = 0; i < queue.length; i++) {
      if (hidden.has(queue[i])) continue;
      hidden.add(queue[i]);
      queue.push(...(children.get(queue[i]) ?? []));
    }
  }
  return hidden;
}

export function decorateFlowGraph(
  rawNodes: MindMapFlowNode[],
  rawEdges: Edge[],
): { nodes: MindMapFlowNode[]; edges: Edge[] } {
  if (!rawNodes.length) {
    return { nodes: [], edges: [] };
  }

  const rootId = findRootId(rawNodes, rawEdges) ?? rawNodes[0].id;
  const outgoing = new Map<string, string[]>();
  const undirected = new Map<string, string[]>();

  for (const n of rawNodes) {
    outgoing.set(n.id, []);
    undirected.set(n.id, []);
  }
  for (const e of rawEdges) {
    if (!outgoing.has(e.source) || !outgoing.has(e.target) || e.source === e.target) {
      continue;
    }
    outgoing.get(e.source)!.push(e.target);
    undirected.get(e.source)!.push(e.target);
    undirected.get(e.target)!.push(e.source);
  }

  const depthMap = new Map<string, number>();
  const branchMap = new Map<string, number>();
  const visited = new Set<string>([rootId]);
  const queue: string[] = [rootId];
  depthMap.set(rootId, 0);

  let nextBranchIdx = 0;

  while (queue.length > 0) {
    const current = queue.shift()!;
    const currentDepth = depthMap.get(current) ?? 0;
    const neighbors = [
      ...(outgoing.get(current) ?? []),
      ...(undirected.get(current) ?? []),
    ];

    for (const next of neighbors) {
      if (!visited.has(next)) {
        visited.add(next);
        depthMap.set(next, currentDepth + 1);
        if (current === rootId) {
          branchMap.set(next, nextBranchIdx++);
        } else {
          branchMap.set(next, branchMap.get(current) ?? 0);
        }
        queue.push(next);
      }
    }
  }

  for (const n of rawNodes) {
    if (!visited.has(n.id)) {
      depthMap.set(n.id, 1);
      branchMap.set(n.id, nextBranchIdx++);
    }
  }

  const posMap = new Map<string, { x: number; y: number }>();
  for (const n of rawNodes) {
    posMap.set(n.id, n.position);
  }

  const styledNodes: MindMapFlowNode[] = rawNodes.map((n) => {
    const depth = depthMap.get(n.id) ?? 1;
    const isRoot = n.id === rootId;
    const branchIdx = branchMap.get(n.id) ?? 0;
    const accent = isRoot
      ? ROOT_ACCENT
      : BRANCH_PALETTE[branchIdx % BRANCH_PALETTE.length];

    return {
      ...n,
      type: "mindmap",
      data: {
        ...n.data,
        depth,
        accent,
        isRoot,
      },
    };
  });

  const styledEdges: Edge[] = rawEdges.map((e) => {
    const srcPos = posMap.get(e.source) ?? { x: 0, y: 0 };
    const tgtPos = posMap.get(e.target) ?? { x: 0, y: 0 };
    const goesRight = tgtPos.x >= srcPos.x;

    const targetDepth = depthMap.get(e.target) ?? 2;
    const branchIdx =
      e.source === rootId
        ? (branchMap.get(e.target) ?? 0)
        : (branchMap.get(e.source) ?? branchMap.get(e.target) ?? 0);
    const stroke = BRANCH_PALETTE[branchIdx % BRANCH_PALETTE.length];
    const hasLabel = Boolean(String(e.label ?? "").trim());

    return {
      ...e,
      type: "default",
      sourceHandle: goesRight ? "sr" : "sl",
      targetHandle: goesRight ? "tl" : "tr",
      markerEnd: {
        type: MarkerType.ArrowClosed,
        width: 14,
        height: 14,
        color: stroke,
      },
      style: {
        stroke,
        strokeWidth: targetDepth <= 1 ? 2.4 : 1.75,
        opacity: 0.85,
      },
      ...(hasLabel
        ? {
            labelStyle: {
              fontSize: 11,
              fontWeight: 500,
              fill: "var(--foreground)",
            },
            labelBgStyle: {
              fill: "var(--card)",
              fillOpacity: 0.92,
              stroke: "var(--border)",
              strokeWidth: 1,
            },
            labelBgPadding: [6, 3] as [number, number],
            labelBgBorderRadius: 6,
          }
        : {}),
    };
  });

  return { nodes: styledNodes, edges: styledEdges };
}

export function computeClientMindMapLayout(
  rawNodes: MindMapFlowNode[],
  rawEdges: Edge[],
): MindMapFlowNode[] {
  if (!rawNodes.length) return rawNodes;

  const SLOT_Y = 108;
  const BRANCH_GAP_SLOTS = 0.35;
  const LEVEL1_X = 320;
  const SUBLEVEL_X = 275;

  const rootId = findRootId(rawNodes, rawEdges) ?? rawNodes[0].id;
  const outgoing = new Map<string, string[]>();
  const undirected = new Map<string, string[]>();
  const children = new Map<string, string[]>();

  for (const n of rawNodes) {
    outgoing.set(n.id, []);
    undirected.set(n.id, []);
    children.set(n.id, []);
  }

  for (const e of rawEdges) {
    if (!outgoing.has(e.source) || !outgoing.has(e.target) || e.source === e.target) {
      continue;
    }
    outgoing.get(e.source)!.push(e.target);
    undirected.get(e.source)!.push(e.target);
    undirected.get(e.target)!.push(e.source);
  }

  const visited = new Set<string>([rootId]);
  const queue: string[] = [rootId];

  while (queue.length > 0) {
    const u = queue.shift()!;
    for (const v of [...(outgoing.get(u) ?? []), ...(undirected.get(u) ?? [])]) {
      if (!visited.has(v)) {
        visited.add(v);
        children.get(u)!.push(v);
        queue.push(v);
      }
    }
  }
  for (const n of rawNodes) {
    if (!visited.has(n.id)) {
      visited.add(n.id);
      children.get(rootId)!.push(n.id);
    }
  }

  const leafCounts = new Map<string, number>();
  function countLeaves(id: string): number {
    const kids = children.get(id) ?? [];
    if (!kids.length) {
      leafCounts.set(id, 1);
      return 1;
    }
    const sum = kids.reduce((acc, k) => acc + countLeaves(k), 0);
    leafCounts.set(id, sum);
    return sum;
  }
  countLeaves(rootId);

  const topBranches = children.get(rootId) ?? [];
  const rightBranches: string[] = [];
  const leftBranches: string[] = [];

  if (topBranches.length <= 1) {
    rightBranches.push(...topBranches);
  } else {
    const sorted = [...topBranches].sort(
      (a, b) => (leafCounts.get(b) ?? 1) - (leafCounts.get(a) ?? 1),
    );
    let rw = 0;
    let lw = 0;
    for (const b of sorted) {
      const w = leafCounts.get(b) ?? 1;
      if (rw <= lw) {
        rightBranches.push(b);
        rw += w;
      } else {
        leftBranches.push(b);
        lw += w;
      }
    }
  }

  const positions = new Map<string, { x: number; y: number }>();
  positions.set(rootId, { x: 0, y: 0 });

  function layoutSubtree(
    id: string,
    depth: number,
    sideSign: number,
    startY: number,
  ): number {
    const x = sideSign * (LEVEL1_X + (depth - 1) * SUBLEVEL_X);
    const kids = children.get(id) ?? [];
    if (!kids.length) {
      positions.set(id, { x, y: startY });
      return startY + SLOT_Y;
    }
    let curY = startY;
    let firstY: number | null = null;
    let lastY = startY;
    for (const c of kids) {
      curY = layoutSubtree(c, depth + 1, sideSign, curY);
      const cy = positions.get(c)!.y;
      if (firstY === null) firstY = cy;
      lastY = cy;
    }
    positions.set(id, { x, y: ((firstY ?? startY) + lastY) / 2 });
    return curY;
  }

  function layoutSide(branches: string[], sideSign: number) {
    if (!branches.length) return;
    const totalSlots =
      branches.reduce((acc, b) => acc + (leafCounts.get(b) ?? 1), 0) +
      Math.max(0, branches.length - 1) * BRANCH_GAP_SLOTS;
    let cursorY = -((totalSlots - 1) * SLOT_Y) / 2;
    for (const b of branches) {
      cursorY = layoutSubtree(b, 1, sideSign, cursorY);
      cursorY += BRANCH_GAP_SLOTS * SLOT_Y;
    }
  }

  layoutSide(rightBranches, 1);
  layoutSide(leftBranches, -1);

  return rawNodes.map((n) => ({
    ...n,
    position: positions.get(n.id) ?? n.position,
  }));
}

export function exportMindMapPng(
  nodes: MindMapFlowNode[],
  edges: Edge[],
  id: string,
  isDark: boolean,
) {
  if (!nodes.length) return;
  const cardW = 200;
  const cardH = 56;
  const pad = 64;
  const minX = Math.min(...nodes.map((n) => n.position.x)) - pad;
  const minY = Math.min(...nodes.map((n) => n.position.y)) - pad;
  const maxX = Math.max(...nodes.map((n) => n.position.x + cardW)) + pad;
  const maxY = Math.max(...nodes.map((n) => n.position.y + cardH)) + pad;
  const w = Math.max(480, maxX - minX);
  const h = Math.max(320, maxY - minY);
  const scale = Math.min(2, 4096 / w, 4096 / h);

  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(w * scale);
  canvas.height = Math.ceil(h * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.scale(scale, scale);
  ctx.fillStyle = isDark ? "#080c18" : "#f8fafc";
  ctx.fillRect(0, 0, w, h);
  ctx.translate(-minX, -minY);

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  for (const e of edges) {
    const a = nodeMap.get(e.source);
    const b = nodeMap.get(e.target);
    if (!a || !b) continue;
    const goesRight = b.position.x >= a.position.x;
    const sx = a.position.x + (goesRight ? cardW : 0);
    const sy = a.position.y + cardH / 2;
    const tx = b.position.x + (goesRight ? 0 : cardW);
    const ty = b.position.y + cardH / 2;
    const dx = Math.abs(tx - sx) * 0.45;

    ctx.strokeStyle =
      typeof e.style?.stroke === "string" ? e.style.stroke : "#6366f1";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.bezierCurveTo(
      sx + (goesRight ? dx : -dx),
      sy,
      tx + (goesRight ? -dx : dx),
      ty,
      tx,
      ty,
    );
    ctx.stroke();

    const label = String(e.label ?? "").trim();
    if (label) {
      ctx.font = "500 11px sans-serif";
      ctx.fillStyle = isDark ? "#cbd5e1" : "#475569";
      ctx.textAlign = "center";
      ctx.fillText(label, (sx + tx) / 2, (sy + ty) / 2 - 6, 140);
    }
  }

  for (const n of nodes) {
    const accent = n.data.accent ?? ROOT_ACCENT;
    const isRoot = Boolean(n.data.isRoot);

    ctx.beginPath();
    ctx.roundRect(n.position.x, n.position.y, cardW, cardH, 12);
    if (isRoot) {
      ctx.fillStyle = "#7c3aed";
      ctx.fill();
    } else {
      ctx.fillStyle = isDark ? "#111827" : "#ffffff";
      ctx.fill();
      ctx.strokeStyle = isDark ? "#263247" : "#e2e8f0";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(n.position.x, n.position.y, 6, cardH, [12, 0, 0, 12]);
      ctx.fill();
    }

    ctx.font = isRoot ? "700 14px sans-serif" : "600 13px sans-serif";
    ctx.fillStyle = isRoot ? "#ffffff" : isDark ? "#f8fafc" : "#0f172a";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(
      n.data.label,
      n.position.x + 16,
      n.position.y + cardH / 2,
      cardW - 28,
    );
  }

  const link = document.createElement("a");
  link.download = `mindmap-${id}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}
