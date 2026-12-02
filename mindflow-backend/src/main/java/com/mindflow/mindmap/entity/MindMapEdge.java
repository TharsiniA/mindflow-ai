package com.mindflow.mindmap.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "mind_map_edges")
public class MindMapEdge {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "mind_map_id", nullable = false)
    private MindMap mindMap;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "source_node_id", nullable = false)
    private MindMapNode sourceNode;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "target_node_id", nullable = false)
    private MindMapNode targetNode;

    @Column(length = 200)
    private String label;

    public MindMapEdge() {
    }

    public Long getId() {
        return id;
    }

    public MindMap getMindMap() {
        return mindMap;
    }

    public void setMindMap(MindMap mindMap) {
        this.mindMap = mindMap;
    }

    public MindMapNode getSourceNode() {
        return sourceNode;
    }

    public void setSourceNode(MindMapNode sourceNode) {
        this.sourceNode = sourceNode;
    }

    public MindMapNode getTargetNode() {
        return targetNode;
    }

    public void setTargetNode(MindMapNode targetNode) {
        this.targetNode = targetNode;
    }

    public String getLabel() {
        return label;
    }

    public void setLabel(String label) {
        this.label = label;
    }
}