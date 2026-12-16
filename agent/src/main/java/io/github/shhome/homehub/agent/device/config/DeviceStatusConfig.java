package io.github.shhome.homehub.agent.device.config;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Configuration
@EnableConfigurationProperties(DeviceStatusProperties.class)
public class DeviceStatusConfig {
}
