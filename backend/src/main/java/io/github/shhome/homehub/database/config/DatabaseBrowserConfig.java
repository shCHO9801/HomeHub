package io.github.shhome.homehub.database.config;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Configuration
@EnableConfigurationProperties(CalendarDatabaseProperties.class)
public class DatabaseBrowserConfig {
}
