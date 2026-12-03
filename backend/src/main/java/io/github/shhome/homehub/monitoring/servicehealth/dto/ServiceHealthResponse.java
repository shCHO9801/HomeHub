package io.github.shhome.homehub.monitoring.servicehealth.dto;

import io.github.shhome.homehub.monitoring.servicehealth.service.ServiceHealthStatus;

import java.time.OffsetDateTime;

public record ServiceHealthResponse(
        String name,
        ServiceHealthStatus status,
        Integer statusCode,
        Long responseTimeMillis,
        OffsetDateTime checkedAt
) {
}
