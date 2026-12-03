package com.mindflow.mindmap.service;

import com.mindflow.mindmap.dto.*;
import com.mindflow.mindmap.entity.*;
import com.mindflow.mindmap.repository.*;
import com.mindflow.user.User;
import com.mindflow.user.UserRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.*;

@Service
@Transactional
public class MindMapService {

    private final MindMapRepository mindMapRepository;
    private final MindMapNodeRepository nodeRepository;
    private final MindMapEdgeRepository edgeRepository;
    private final UserRepository userRepository;

    public MindMapService(
            MindMapRepository mindMapRepository,
            MindMapNodeRepository nodeRepository,
            MindMapEdgeRepository edgeRepository,
            UserRepository userRepository) {

        this.mindMapRepository = mindMapRepository;
        this.nodeRepository = nodeRepository;
        this.edgeRepository = edgeRepository;
        this.userRepository = userRepository;
    }

    // Create a new mind map
    public MindMapResponse createMindMap(
            String email,
            CreateMindMapRequest request) {

        User user = getUser(email);

        MindMap mindMap = new MindMap();
        mindMap.setUser(user);
        mindMap.setTitle(request.title().trim());
        mindMap.setDescription(request.description());

        MindMap saved = mindMapRepository.saveAndFlush(mindMap);

        return mapToResponse(saved);
    }

    // Get all mind maps belonging to the current user
    @Transactional(readOnly = true)
    public List<MindMapSummaryResponse> getAllMindMaps(
            String email) {

        User user = getUser(email);

        return mindMapRepository
                .findAllByUserIdOrderByUpdatedAtDesc(user.getId())
                .stream()
                .map(map -> new MindMapSummaryResponse(
                        map.getId(),
                        map.getTitle(),
                        map.getDescription(),
                        map.getCreatedAt(),
                        map.getUpdatedAt()
                ))
                .toList();
    }

    // Get a specific mind map
    @Transactional(readOnly = true)
    public MindMapResponse getMindMap(
            String email, Long mindMapId) {

        MindMap mindMap = getOwnedMindMap(email, mindMapId);

        return mapToResponse(mindMap);
    }

    // Update mind map details
    public MindMapResponse updateMindMap(
            String email,
            Long mindMapId,
            UpdateMindMapRequest request) {

        MindMap mindMap = getOwnedMindMap(email, mindMapId);

        mindMap.setTitle(request.title().trim());
        mindMap.setDescription(request.description());

        return mapToResponse(
                mindMapRepository.saveAndFlush(mindMap)
        );
    }

    // Delete a mind map and its graph
    public void deleteMindMap(
            String email, Long mindMapId) {

        MindMap mindMap = getOwnedMindMap(email, mindMapId);

        edgeRepository.deleteAllByMindMapId(mindMapId);
        edgeRepository.flush();

        nodeRepository.deleteAllByMindMapId(mindMapId);
        nodeRepository.flush();

        mindMapRepository.delete(mindMap);
    }

    // Save or replace the complete graph
    // Save graph while preserving existing node identities
    public MindMapResponse saveGraph(
            String email,
            Long mindMapId,
            SaveGraphRequest request) {

        MindMap mindMap = getOwnedMindMap(email, mindMapId);

        validateGraph(request);

        // Load existing nodes belonging to this mind map
        List<MindMapNode> existingNodes =
                nodeRepository.findAllByMindMapId(mindMapId);

        Map<Long, MindMapNode> existingNodeMap =
                new HashMap<>();

        for (MindMapNode node : existingNodes) {
            existingNodeMap.put(node.getId(), node);
        }

        Set<Long> retainedNodeIds = new HashSet<>();

        // Validate existing database node IDs
        for (NodeRequest nodeRequest : request.nodes()) {

            if (nodeRequest.id() != null) {

                if (!existingNodeMap.containsKey(
                        nodeRequest.id())) {

                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "Invalid node ID for this mind map"
                    );
                }

                if (!retainedNodeIds.add(nodeRequest.id())) {

                    throw new ResponseStatusException(
                            HttpStatus.BAD_REQUEST,
                            "Duplicate database node ID"
                    );
                }
            }
        }

        // Remove existing edges before updating nodes
        edgeRepository.deleteAllByMindMapId(mindMapId);
        edgeRepository.flush();

        // Delete only nodes removed from the graph
        for (MindMapNode existingNode : existingNodes) {

            if (!retainedNodeIds.contains(
                    existingNode.getId())) {

                nodeRepository.delete(existingNode);
            }
        }

        nodeRepository.flush();

        Map<String, MindMapNode> savedNodes =
                new HashMap<>();

        // Create new nodes or update existing nodes
        for (NodeRequest nodeRequest : request.nodes()) {

            MindMapNode node;

            if (nodeRequest.id() == null) {

                node = new MindMapNode();
                node.setMindMap(mindMap);

            } else {

                node = existingNodeMap.get(
                        nodeRequest.id()
                );
            }

            node.setLabel(nodeRequest.label().trim());
            node.setPositionX(nodeRequest.positionX());
            node.setPositionY(nodeRequest.positionY());

            MindMapNode savedNode =
                    nodeRepository.save(node);

            savedNodes.put(
                    nodeRequest.clientId(),
                    savedNode
            );
        }

        nodeRepository.flush();

        // Recreate graph edges
        for (EdgeRequest edgeRequest : request.edges()) {

            MindMapEdge edge = new MindMapEdge();

            edge.setMindMap(mindMap);

            edge.setSourceNode(
                    savedNodes.get(edgeRequest.source())
            );

            edge.setTargetNode(
                    savedNodes.get(edgeRequest.target())
            );

            edge.setLabel(edgeRequest.label());

            edgeRepository.save(edge);
        }

        edgeRepository.flush();

        // Update mind map modification timestamp
        mindMap.touch();

        mindMapRepository.saveAndFlush(mindMap);

        return mapToResponse(mindMap);
    }
    // Validate graph data
    private void validateGraph(SaveGraphRequest request) {

        Set<String> nodeIds = new HashSet<>();

        for (NodeRequest node : request.nodes()) {

            if (!nodeIds.add(node.clientId())) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Duplicate node ID: " + node.clientId()
                );
            }

            if (!Double.isFinite(node.positionX())
                    || !Double.isFinite(node.positionY())) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid node position"
                );
            }
        }

        for (EdgeRequest edge : request.edges()) {

            if (!nodeIds.contains(edge.source())
                    || !nodeIds.contains(edge.target())) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Edge references an invalid node"
                );
            }

            if (edge.source().equals(edge.target())) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Self-loop edges are not allowed"
                );
            }
        }
    }

    // Find authenticated user
    private User getUser(String email) {

        return userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.UNAUTHORIZED,
                                "User not found"
                        )
                );
    }

    // Verify mind map ownership
    private MindMap getOwnedMindMap(
            String email, Long mindMapId) {

        User user = getUser(email);

        return mindMapRepository
                .findByIdAndUserId(mindMapId, user.getId())
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Mind map not found"
                        )
                );
    }

    // Convert entity into response DTO
    private MindMapResponse mapToResponse(MindMap mindMap) {

        List<NodeResponse> nodes = nodeRepository
                .findAllByMindMapId(mindMap.getId())
                .stream()
                .map(node -> new NodeResponse(
                        node.getId(),
                        node.getLabel(),
                        node.getPositionX(),
                        node.getPositionY()
                ))
                .toList();

        List<EdgeResponse> edges = edgeRepository
                .findAllByMindMapId(mindMap.getId())
                .stream()
                .map(edge -> new EdgeResponse(
                        edge.getId(),
                        edge.getSourceNode().getId(),
                        edge.getTargetNode().getId(),
                        edge.getLabel()
                ))
                .toList();

        return new MindMapResponse(
                mindMap.getId(),
                mindMap.getTitle(),
                mindMap.getDescription(),
                mindMap.getCreatedAt(),
                mindMap.getUpdatedAt(),
                nodes,
                edges
        );
    }
    
    @Transactional
    public MindMapResponse createMindMapWithGraph(
            String email,
            CreateMindMapRequest request,
            SaveGraphRequest graphRequest) {

        MindMapResponse createdMindMap =
                createMindMap(email, request);

        return saveGraph(
                email,
                createdMindMap.id(),
                graphRequest
        );
    }
}