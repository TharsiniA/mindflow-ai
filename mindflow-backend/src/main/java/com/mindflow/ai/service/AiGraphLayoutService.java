package com.mindflow.ai.service;

import com.mindflow.ai.dto.GeneratedEdge;
import com.mindflow.ai.dto.GeneratedMindMap;
import com.mindflow.ai.dto.GeneratedNode;
import com.mindflow.mindmap.dto.NodeRequest;

import org.springframework.stereotype.Component;

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Queue;
import java.util.Set;

/**
 * Deterministic hierarchical bi-directional mind map layout.
 * Separates AI-generated graph semantics from visual positioning and
 * guarantees overlap-free spacing around the central topic.
 */
@Component
public class AiGraphLayoutService {

    private static final double SLOT_Y = 108.0;
    private static final double BRANCH_GAP_SLOTS = 0.35;
    private static final double LEVEL1_X = 320.0;
    private static final double SUBLEVEL_X = 275.0;

    public List<NodeRequest> calculatePositions(GeneratedMindMap mindMap) {
        List<GeneratedNode> rawNodes = mindMap.nodes();
        if (rawNodes == null || rawNodes.isEmpty()) {
            return List.of();
        }

        String rootId = rawNodes.get(0).id();
        Map<String, List<String>> outgoing = new LinkedHashMap<>();
        Map<String, List<String>> undirected = new LinkedHashMap<>();
        Map<String, List<String>> children = new LinkedHashMap<>();

        for (GeneratedNode node : rawNodes) {
            outgoing.put(node.id(), new ArrayList<>());
            undirected.put(node.id(), new ArrayList<>());
            children.put(node.id(), new ArrayList<>());
        }

        if (mindMap.edges() != null) {
            for (GeneratedEdge edge : mindMap.edges()) {
                if (edge == null
                        || !outgoing.containsKey(edge.source())
                        || !outgoing.containsKey(edge.target())
                        || edge.source().equals(edge.target())) {
                    continue;
                }
                outgoing.get(edge.source()).add(edge.target());
                undirected.get(edge.source()).add(edge.target());
                undirected.get(edge.target()).add(edge.source());
            }
        }

        buildSpanningTree(rootId, rawNodes, outgoing, undirected, children);

        Map<String, Integer> leafCounts = new HashMap<>();
        computeLeafCounts(rootId, children, leafCounts);

        List<String> topBranches = children.getOrDefault(rootId, List.of());
        List<String> rightBranches = new ArrayList<>();
        List<String> leftBranches = new ArrayList<>();
        partitionBranches(topBranches, leafCounts, rightBranches, leftBranches);

        Map<String, double[]> positions = new HashMap<>();
        positions.put(rootId, new double[]{0.0, 0.0});

        layoutSide(rightBranches, 1.0, children, leafCounts, positions);
        layoutSide(leftBranches, -1.0, children, leafCounts, positions);

        List<NodeRequest> result = new ArrayList<>(rawNodes.size());
        for (GeneratedNode node : rawNodes) {
            double[] pos = positions.getOrDefault(node.id(), new double[]{0.0, 0.0});
            result.add(new NodeRequest(
                    node.id(),
                    node.label(),
                    Math.round(pos[0] * 10.0) / 10.0,
                    Math.round(pos[1] * 10.0) / 10.0
            ));
        }
        return result;
    }

    private void buildSpanningTree(
            String rootId,
            List<GeneratedNode> rawNodes,
            Map<String, List<String>> outgoing,
            Map<String, List<String>> undirected,
            Map<String, List<String>> children) {

        Set<String> visited = new HashSet<>();
        Queue<String> queue = new ArrayDeque<>();
        visited.add(rootId);
        queue.add(rootId);

        while (!queue.isEmpty()) {
            String current = queue.poll();
            for (String next : outgoing.getOrDefault(current, List.of())) {
                if (visited.add(next)) {
                    children.get(current).add(next);
                    queue.add(next);
                }
            }
            for (String next : undirected.getOrDefault(current, List.of())) {
                if (visited.add(next)) {
                    children.get(current).add(next);
                    queue.add(next);
                }
            }
        }

        // Defensive attachment if invoked directly on an unconnected fixture.
        for (GeneratedNode node : rawNodes) {
            if (visited.add(node.id())) {
                children.get(rootId).add(node.id());
            }
        }
    }

    private int computeLeafCounts(
            String nodeId,
            Map<String, List<String>> children,
            Map<String, Integer> leafCounts) {

        List<String> kids = children.getOrDefault(nodeId, List.of());
        if (kids.isEmpty()) {
            leafCounts.put(nodeId, 1);
            return 1;
        }
        int total = 0;
        for (String child : kids) {
            total += computeLeafCounts(child, children, leafCounts);
        }
        leafCounts.put(nodeId, total);
        return total;
    }

    private void partitionBranches(
            List<String> topBranches,
            Map<String, Integer> leafCounts,
            List<String> rightBranches,
            List<String> leftBranches) {

        if (topBranches.size() <= 1) {
            rightBranches.addAll(topBranches);
            return;
        }

        List<String> ordered = new ArrayList<>(topBranches);
        ordered.sort(Comparator.<String>comparingInt(id -> leafCounts.getOrDefault(id, 1)).reversed());

        int rightWeight = 0;
        int leftWeight = 0;
        for (String branchId : ordered) {
            int weight = leafCounts.getOrDefault(branchId, 1);
            if (rightWeight <= leftWeight) {
                rightBranches.add(branchId);
                rightWeight += weight;
            } else {
                leftBranches.add(branchId);
                leftWeight += weight;
            }
        }
    }

    private void layoutSide(
            List<String> branches,
            double sideSign,
            Map<String, List<String>> children,
            Map<String, Integer> leafCounts,
            Map<String, double[]> positions) {

        if (branches.isEmpty()) {
            return;
        }

        double totalSlots = 0.0;
        for (String branchId : branches) {
            totalSlots += leafCounts.getOrDefault(branchId, 1);
        }
        totalSlots += Math.max(0, branches.size() - 1) * BRANCH_GAP_SLOTS;

        double cursorY = -((totalSlots - 1.0) * SLOT_Y) / 2.0;
        for (String branchId : branches) {
            cursorY = layoutSubtree(branchId, 1, sideSign, cursorY, children, positions);
            cursorY += BRANCH_GAP_SLOTS * SLOT_Y;
        }
    }

    private double layoutSubtree(
            String nodeId,
            int depth,
            double sideSign,
            double startY,
            Map<String, List<String>> children,
            Map<String, double[]> positions) {

        double x = sideSign * (LEVEL1_X + (depth - 1) * SUBLEVEL_X);
        List<String> kids = children.getOrDefault(nodeId, List.of());

        if (kids.isEmpty()) {
            positions.put(nodeId, new double[]{x, startY});
            return startY + SLOT_Y;
        }

        double curY = startY;
        double firstChildY = Double.NaN;
        double lastChildY = Double.NaN;

        for (String child : kids) {
            curY = layoutSubtree(child, depth + 1, sideSign, curY, children, positions);
            double childY = positions.get(child)[1];
            if (Double.isNaN(firstChildY)) {
                firstChildY = childY;
            }
            lastChildY = childY;
        }

        double y = (firstChildY + lastChildY) / 2.0;
        positions.put(nodeId, new double[]{x, y});
        return curY;
    }
}