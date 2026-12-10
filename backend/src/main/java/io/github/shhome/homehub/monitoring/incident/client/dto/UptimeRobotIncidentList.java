package io.github.shhome.homehub.monitoring.incident.client.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import tools.jackson.databind.JsonNode;

import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record UptimeRobotIncidentList(List<Incident> data, String nextLink) {

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Incident(
            String id,
            JsonNode startedAt,
            JsonNode resolvedAt
    ) {
    }
}