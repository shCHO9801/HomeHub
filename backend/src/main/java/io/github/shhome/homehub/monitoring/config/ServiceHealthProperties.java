package io.github.shhome.homehub.monitoring.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.net.URI;
import java.util.List;

@ConfigurationProperties(prefix = "homehub.monitoring.service-health")
public record ServiceHealthProperties(List<Target> targets) {

    public ServiceHealthProperties {
        targets = targets == null ? List.of() : List.copyOf(targets);
    }

    public record Target(String name, URI healthUrl) {
    }
}
