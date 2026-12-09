package io.github.shhome.homehub.synology.incident.scheduler;

import io.github.shhome.homehub.synology.client.SynologySnmpClient;
import io.github.shhome.homehub.synology.incident.service.NasIncidentService;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.concurrent.TimeUnit;

@Component
@RequiredArgsConstructor
@ConditionalOnProperty(
        prefix = "homehub.synology.snmp",
        name = "enabled",
        havingValue = "true"
)
public class NasIncidentScheduler {

    private final SynologySnmpClient snmpClient;
    private final NasIncidentService incidentService;

    @Scheduled(initialDelay = 1, fixedDelay = 1, timeUnit = TimeUnit.MINUTES)
    public void checkNas() {
        boolean reachable = snmpClient.isReachable();
        incidentService.recordCheck(reachable, LocalDateTime.now(ZoneOffset.UTC));
    }
}