package io.github.shhome.homehub.synology.incident.dto;

import io.github.shhome.homehub.synology.incident.entity.NasIncident;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;

public record NasIncidentResponse(
        Long id,
        OffsetDateTime detectedAt,
        OffsetDateTime recoveredAt
) {
    public static NasIncidentResponse from(NasIncident incident) {
        var recoveredAt = incident.getRecoveredAt();

        return new NasIncidentResponse(
                incident.getId(),
                incident.getDetectedAt().atOffset(ZoneOffset.UTC),
                recoveredAt == null ? null : recoveredAt.atOffset(ZoneOffset.UTC)
        );
    }
}