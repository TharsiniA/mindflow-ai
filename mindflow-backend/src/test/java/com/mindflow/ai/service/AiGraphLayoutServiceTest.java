package com.mindflow.ai.service;

import com.mindflow.ai.dto.GeneratedEdge;
import com.mindflow.ai.dto.GeneratedMindMap;
import com.mindflow.ai.dto.GeneratedNode;
import com.mindflow.mindmap.dto.NodeRequest;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.*;

class AiGraphLayoutServiceTest {

    private final AiGraphLayoutService layoutService = new AiGraphLayoutService();

    private void assertNoOverlaps(List<NodeRequest> positioned) {
        double cardWidth = 220.0;
        double cardHeight = 72.0;

        for (int i = 0; i < positioned.size(); i++) {
            NodeRequest a = positioned.get(i);
            assertTrue(Double.isFinite(a.positionX()), "X must be finite for " + a.clientId());
            assertTrue(Double.isFinite(a.positionY()), "Y must be finite for " + a.clientId());

            for (int j = i + 1; j < positioned.size(); j++) {
                NodeRequest b = positioned.get(j);
                double dx = Math.abs(a.positionX() - b.positionX());
                double dy = Math.abs(a.positionY() - b.positionY());
                boolean separated = dx >= cardWidth || dy >= cardHeight;
                assertTrue(
                        separated,
                        () -> "Nodes overlap: " + a.clientId() + " (" + a.positionX() + "," + a.positionY()
                                + ") and " + b.clientId() + " (" + b.positionX() + "," + b.positionY() + ")"
                );
            }
        }
    }

    @Test
    void shouldLayoutHierarchicalMindMapBalancedWithoutOverlaps() {
        List<GeneratedNode> nodes = new ArrayList<>();
        List<GeneratedEdge> edges = new ArrayList<>();

        nodes.add(new GeneratedNode("root", "Photosynthesis"));
        String[] branches = {"Light Reactions", "Calvin Cycle", "Chloroplast", "Factors"};
        int counter = 1;
        for (int b = 0; b < branches.length; b++) {
            String branchId = "b" + b;
            nodes.add(new GeneratedNode(branchId, branches[b]));
            edges.add(new GeneratedEdge("root", branchId, "includes"));
            int leafCount = (b < 2) ? 3 : 2;
            for (int l = 0; l < leafCount; l++) {
                String leafId = "n" + counter++;
                nodes.add(new GeneratedNode(leafId, "Concept " + counter));
                edges.add(new GeneratedEdge(branchId, leafId, "covers"));
            }
        }

        GeneratedMindMap map = new GeneratedMindMap("Photosynthesis", "Overview", nodes, edges);
        List<NodeRequest> positioned = layoutService.calculatePositions(map);

        assertEquals(nodes.size(), positioned.size());
        Map<String, NodeRequest> byId = positioned.stream()
                .collect(Collectors.toMap(NodeRequest::clientId, n -> n));

        assertEquals(0.0, byId.get("root").positionX());
        assertEquals(0.0, byId.get("root").positionY());

        long leftBranches = List.of("b0", "b1", "b2", "b3").stream()
                .filter(id -> byId.get(id).positionX() < 0)
                .count();
        long rightBranches = List.of("b0", "b1", "b2", "b3").stream()
                .filter(id -> byId.get(id).positionX() > 0)
                .count();
        assertEquals(2, leftBranches);
        assertEquals(2, rightBranches);

        assertNoOverlaps(positioned);
    }

    @Test
    void shouldLayoutDeepAndUndirectedEdgesWithoutOverlaps() {
        List<GeneratedNode> nodes = new ArrayList<>();
        for (int i = 0; i < 19; i++) {
            nodes.add(new GeneratedNode("n" + i, "Topic " + i));
        }
        List<GeneratedEdge> edges = List.of(
                new GeneratedEdge("n0", "n1", "branch"),
                new GeneratedEdge("n2", "n0", "reverse-edge"),
                new GeneratedEdge("n0", "n3", "branch"),
                new GeneratedEdge("n1", "n4", "sub"),
                new GeneratedEdge("n1", "n5", "sub"),
                new GeneratedEdge("n4", "n6", "detail"),
                new GeneratedEdge("n4", "n7", "detail"),
                new GeneratedEdge("n2", "n8", "sub"),
                new GeneratedEdge("n2", "n9", "sub"),
                new GeneratedEdge("n2", "n10", "sub"),
                new GeneratedEdge("n3", "n11", "sub"),
                new GeneratedEdge("n3", "n12", "sub"),
                new GeneratedEdge("n11", "n13", "detail"),
                new GeneratedEdge("n11", "n14", "detail"),
                new GeneratedEdge("n12", "n15", "detail"),
                new GeneratedEdge("n12", "n16", "detail"),
                new GeneratedEdge("n10", "n17", "detail"),
                new GeneratedEdge("n10", "n18", "detail")
        );

        GeneratedMindMap map = new GeneratedMindMap("Deep Graph", "Desc", nodes, edges);
        List<NodeRequest> positioned = layoutService.calculatePositions(map);

        assertEquals(19, positioned.size());
        assertNoOverlaps(positioned);
    }
}
