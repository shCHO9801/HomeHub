package io.github.shhome.homehub.synology.client.dto;

public record SnmpSystemData(
        Integer cpuUsagePercent,
        Integer memoryUsagePercent,
        Integer temperatureCelsius
) {
}
