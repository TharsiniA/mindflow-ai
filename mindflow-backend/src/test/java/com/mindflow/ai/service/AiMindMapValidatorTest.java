package com.mindflow.ai.service;

import com.mindflow.ai.dto.GeneratedMindMap;
import com.mindflow.ai.dto.GeneratedNode;
import com.mindflow.ai.dto.GeneratedEdge;
import com.mindflow.ai.exception.AiGenerationException;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class AiMindMapValidatorTest {

    private AiMindMapValidator validator;

    @BeforeEach
    void setUp() {
        validator = new AiMindMapValidator();
    }

    // Helper: create valid nodes
    private List<GeneratedNode> createNodes(int count) {

        List<GeneratedNode> nodes = new ArrayList<>();

        for (int i = 1; i <= count; i++) {

            nodes.add(new GeneratedNode(
                    "node" + i,
                    "Topic " + i
            ));
        }

        return nodes;
    }

    // Helper: create connected edges
    private List<GeneratedEdge> createEdges(int count) {

        List<GeneratedEdge> edges = new ArrayList<>();

        for (int i = 2; i <= count; i++) {

            edges.add(new GeneratedEdge(
                    "node1",
                    "node" + i,
                    "Related to"
            ));
        }

        return edges;
    }

    // Helper: create a valid mind map
    private GeneratedMindMap createValidMindMap() {

        return new GeneratedMindMap(
                "Java Programming",
                "Java programming concepts",
                createNodes(8),
                createEdges(8)
        );
    }

    // Helper: validate expected exception
    private void assertInvalid(
            GeneratedMindMap map,
            String expectedMessage
    ) {

        AiGenerationException exception = assertThrows(
                AiGenerationException.class,
                () -> validator.validate(map)
        );

        assertEquals(
                expectedMessage,
                exception.getMessage()
        );
    }

    // Test 1: Valid connected mind map
    @Test
    void shouldAcceptValidConnectedMindMap() {

        assertDoesNotThrow(() ->
                validator.validate(createValidMindMap())
        );
    }

    // Test 2: Null mind map
    @Test
    void shouldRejectNullMindMap() {

        assertInvalid(
                null,
                "AI returned an empty mind map"
        );
    }

    // Test 3: Invalid title
    @Test
    void shouldRejectInvalidTitle() {

        GeneratedMindMap valid = createValidMindMap();

        GeneratedMindMap invalid = new GeneratedMindMap(
                " ",
                valid.description(),
                valid.nodes(),
                valid.edges()
        );

        assertInvalid(
                invalid,
                "Invalid mind map title"
        );
    }

    // Test 4: Description exceeds maximum length
    @Test
    void shouldRejectLongDescription() {

        GeneratedMindMap valid = createValidMindMap();

        GeneratedMindMap invalid = new GeneratedMindMap(
                valid.title(),
                "A".repeat(5001),
                valid.nodes(),
                valid.edges()
        );

        assertInvalid(
                invalid,
                "Mind map description is too long"
        );
    }

    // Test 5: Fewer than 8 nodes
    @Test
    void shouldRejectTooFewNodes() {

        GeneratedMindMap invalid = new GeneratedMindMap(
                "Java Programming",
                "Java concepts",
                createNodes(7),
                createEdges(7)
        );

        assertInvalid(
                invalid,
                "Mind map must contain 8 to 20 nodes"
        );
    }

    // Test 6: More than 20 nodes
    @Test
    void shouldRejectTooManyNodes() {

        GeneratedMindMap invalid = new GeneratedMindMap(
                "Java Programming",
                "Java concepts",
                createNodes(21),
                createEdges(21)
        );

        assertInvalid(
                invalid,
                "Mind map must contain 8 to 20 nodes"
        );
    }

    // Test 7: Invalid node ID
    @Test
    void shouldRejectInvalidNodeId() {

        List<GeneratedNode> nodes = createNodes(8);

        nodes.set(0, new GeneratedNode(
                "",
                "Java"
        ));

        GeneratedMindMap invalid = new GeneratedMindMap(
                "Java Programming",
                "Java concepts",
                nodes,
                createEdges(8)
        );

        assertInvalid(
                invalid,
                "Invalid node ID"
        );
    }

    // Test 8: Invalid node label
    @Test
    void shouldRejectInvalidNodeLabel() {

        List<GeneratedNode> nodes = createNodes(8);

        nodes.set(0, new GeneratedNode(
                "node1",
                "A".repeat(501)
        ));

        GeneratedMindMap invalid = new GeneratedMindMap(
                "Java Programming",
                "Java concepts",
                nodes,
                createEdges(8)
        );

        assertInvalid(
                invalid,
                "Invalid node label"
        );
    }

    // Test 9: Duplicate node IDs
    @Test
    void shouldRejectDuplicateNodeIds() {

        List<GeneratedNode> nodes = createNodes(8);

        nodes.set(1, new GeneratedNode(
                "node1",
                "Duplicate node"
        ));

        GeneratedMindMap invalid = new GeneratedMindMap(
                "Java Programming",
                "Java concepts",
                nodes,
                createEdges(8)
        );

        assertInvalid(
                invalid,
                "Duplicate node ID"
        );
    }

    // Test 10: Empty edges
    @Test
    void shouldRejectEmptyEdges() {

        GeneratedMindMap invalid = new GeneratedMindMap(
                "Java Programming",
                "Java concepts",
                createNodes(8),
                List.of()
        );

        assertInvalid(
                invalid,
                "Invalid mind map edges"
        );
    }

    // Test 11: Edge references nonexistent node
    @Test
    void shouldRejectInvalidEdgeReference() {

        List<GeneratedEdge> edges = createEdges(8);

        edges.add(new GeneratedEdge(
                "node1",
                "unknownNode",
                "Invalid connection"
        ));

        GeneratedMindMap invalid = new GeneratedMindMap(
                "Java Programming",
                "Java concepts",
                createNodes(8),
                edges
        );

        assertInvalid(
                invalid,
                "Edge references an invalid node"
        );
    }

    // Test 12: Self-loop edge
    @Test
    void shouldRejectSelfLoopEdge() {

        List<GeneratedEdge> edges = createEdges(8);

        edges.add(new GeneratedEdge(
                "node1",
                "node1",
                "Self connection"
        ));

        GeneratedMindMap invalid = new GeneratedMindMap(
                "Java Programming",
                "Java concepts",
                createNodes(8),
                edges
        );

        assertInvalid(
                invalid,
                "Self-loop edges are not allowed"
        );
    }

    // Test 13: Duplicate edge
    @Test
    void shouldRejectDuplicateEdge() {

        List<GeneratedEdge> edges = createEdges(8);

        edges.add(new GeneratedEdge(
                "node1",
                "node2",
                "Duplicate connection"
        ));

        GeneratedMindMap invalid = new GeneratedMindMap(
                "Java Programming",
                "Java concepts",
                createNodes(8),
                edges
        );

        assertInvalid(
                invalid,
                "Duplicate edge detected"
        );
    }

    // Test 14: Disconnected graph
    @Test
    void shouldRejectDisconnectedGraph() {

        GeneratedMindMap invalid = new GeneratedMindMap(
                "Java Programming",
                "Java concepts",
                createNodes(8),
                createEdges(7)
        );

        assertInvalid(
                invalid,
                "Mind map contains disconnected nodes"
        );
    }

    // Test 15: Edge label exceeds maximum length
    @Test
    void shouldRejectLongEdgeLabel() {

        List<GeneratedEdge> edges = createEdges(8);

        edges.set(0, new GeneratedEdge(
                "node1",
                "node2",
                "A".repeat(201)
        ));

        GeneratedMindMap invalid = new GeneratedMindMap(
                "Java Programming",
                "Java concepts",
                createNodes(8),
                edges
        );

        assertInvalid(
                invalid,
                "Edge label is too long"
        );
    }
}