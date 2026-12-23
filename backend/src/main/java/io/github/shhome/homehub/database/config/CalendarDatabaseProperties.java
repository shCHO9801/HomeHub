package io.github.shhome.homehub.database.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "homehub.database.calendar")
public record CalendarDatabaseProperties(
        boolean enabled,
        String url,
        String username,
        String password
) {
}
