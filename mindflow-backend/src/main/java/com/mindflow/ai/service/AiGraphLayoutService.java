package com.mindflow.ai.service;

import com.mindflow.ai.dto.GeneratedMindMap;
import com.mindflow.ai.dto.GeneratedNode;
import com.mindflow.mindmap.dto.NodeRequest;

import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
public class AiGraphLayoutService {

    public List<NodeRequest> calculatePositions(
            GeneratedMindMap mindMap) {

        List<NodeRequest> nodes = new ArrayList<>();

        double centerX = 800;
        double centerY = 800;

        int totalNodes = mindMap.nodes().size();

        double radius = Math.max(
                300,
                (totalNodes - 1) * 220.0 / (2 * Math.PI)
        );

        for (int i = 0; i < totalNodes; i++) {

            GeneratedNode node = mindMap.nodes().get(i);

            double x;
            double y;

            if (i == 0) {

                x = centerX;
                y = centerY;

            } else {

                double angle =
                        2 * Math.PI * (i - 1)
                                / (totalNodes - 1);

                x = centerX + radius * Math.cos(angle);
                y = centerY + radius * Math.sin(angle);
            }

            nodes.add(new NodeRequest(
                    node.id(),
                    node.label(),
                    x,
                    y
            ));
        }

        return nodes;
    }
}