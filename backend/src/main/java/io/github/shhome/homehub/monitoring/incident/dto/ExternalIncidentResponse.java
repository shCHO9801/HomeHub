package io.github.shhome.homehub.monitoring.incident.dto;

import java.time.OffsetDateTime;

public record ExternalIncidentResponse(
        String id,
        OffsetDateTime detectedAt,
        OffsetDateTime recoveredAt
) {
}