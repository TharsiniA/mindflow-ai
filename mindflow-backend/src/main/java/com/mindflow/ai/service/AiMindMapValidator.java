package com.mindflow.ai.service;

import com.mindflow.ai.dto.GeneratedMindMap;
import com.mindflow.ai.dto.GeneratedNode;
import com.mindflow.ai.dto.GeneratedEdge;
import com.mindflow.ai.exception.AiGenerationException;

import org.springframework.stereotype.Component;

import java.util.*;

@Component
public class AiMindMapValidator {

    public void validate(GeneratedMindMap map) {

        if (map == null) {
            fail("AI returned an empty mind map");
        }

        if (map.title() == null ||
                map.title().isBlank() ||
                map.title().length() > 200) {
            fail("Invalid mind map title");
        }

        if (map.description() != null &&
                map.description().length() > 5000) {
            fail("Mind map description is too long");
        }

        if (map.nodes() == null ||
                map.nodes().size() < 8 ||
                map.nodes().size() > 20) {
            fail("Mind map must contain 8 to 20 nodes");
        }

        if (map.edges() == null ||
                map.edges().isEmpty() ||
                map.edges().size() > 500) {
            fail("Invalid mind map edges");
        }

        Set<String> nodeIds = new HashSet<>();
        Map<String, List<String>> adjacency = new HashMap<>();

        for (GeneratedNode node : map.nodes()) {

            if (node == null ||
                    node.id() == null ||
                    node.id().isBlank() ||
                    node.id().length() > 100) {
                fail("Invalid node ID");
            }

            if (node.label() == null ||
                    node.label().isBlank() ||
                    node.label().length() > 500) {
                fail("Invalid node label");
            }

            if (!nodeIds.add(node.id())) {
                fail("Duplicate node ID");
            }

            adjacency.put(node.id(), new ArrayList<>());
        }

        Set<List<String>> edgeKeys = new HashSet<>();

        for (GeneratedEdge edge : map.edges()) {

            if (edge == null ||
                    !nodeIds.contains(edge.source()) ||
                    !nodeIds.contains(edge.target())) {
                fail("Edge references an invalid node");
            }

            if (edge.source().equals(edge.target())) {
                fail("Self-loop edges are not allowed");
            }

            if (edge.label() != null &&
                    edge.label().length() > 200) {
                fail("Edge label is too long");
            }

            if (!edgeKeys.add(
                    List.of(edge.source(), edge.target()))) {
                fail("Duplicate edge detected");
            }

            adjacency.get(edge.source()).add(edge.target());
            adjacency.get(edge.target()).add(edge.source());
        }

        // Check graph connectivity using BFS

        Set<String> visited = new HashSet<>();
        Queue<String> queue = new ArrayDeque<>();

        String firstNode = map.nodes().get(0).id();

        queue.add(firstNode);
        visited.add(firstNode);

        while (!queue.isEmpty()) {

            String current = queue.poll();

            for (String neighbour : adjacency.get(current)) {

                if (visited.add(neighbour)) {
                    queue.add(neighbour);
                }
            }
        }

        if (visited.size() != nodeIds.size()) {
            fail("Mind map contains disconnected nodes");
        }
    }

    private void fail(String message) {
        throw new AiGenerationException(message);
    }
}