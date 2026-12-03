package io.github.shhome.homehub.monitoring.servicehealth.service;

import io.github.shhome.homehub.monitoring.config.ServiceHealthProperties;
import io.github.shhome.homehub.monitoring.servicehealth.dto.ServiceHealthResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ServiceHealthService {

    private final ServiceHealthProperties properties;
    private final ServiceHealthChecker checker;

    public List<ServiceHealthResponse> getServiceStatuses() {
        return properties.targets().stream()
                .map(this::checkTarget)
                .toList();
    }

    private ServiceHealthResponse checkTarget(
            ServiceHealthProperties.Target target
    ) {
        var result = checker.check(target);

        return new ServiceHealthResponse(
                target.name(),
                ServiceHealthStatus.from(result),
                result.statusCode(),
                result.responseTimeMillis(),
                OffsetDateTime.now(ZoneOffset.UTC)
        );
    }
}
