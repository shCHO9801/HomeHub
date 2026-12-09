package io.github.shhome.homehub.synology.history.dto;

import io.github.shhome.homehub.synology.history.entity.NasMonitoringSnapshot;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;

public record NasMonitoringHistoryResponse(
        Byte cpuUsagePercent,
        Byte memoryUsagePercent,
        Short temperatureCelsius,
        OffsetDateTime collectedAt
) {
    public static NasMonitoringHistoryResponse from(NasMonitoringSnapshot snapshot) {
        return new NasMonitoringHistoryResponse(
                snapshot.getCpuUsagePercent(),
                snapshot.getMemoryUsagePercent(),
                snapshot.getTemperatureCelsius(),
                snapshot.getCollectedAt().atOffset(ZoneOffset.UTC)
        );
    }
}
