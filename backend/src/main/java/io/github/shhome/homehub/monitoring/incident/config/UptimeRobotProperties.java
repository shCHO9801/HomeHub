package io.github.shhome.homehub.monitoring.incident.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "homehub.monitoring.uptime-robot")
public record UptimeRobotProperties(
        boolean enabled,
        String apiKey,
        Long monitorId
) {
}