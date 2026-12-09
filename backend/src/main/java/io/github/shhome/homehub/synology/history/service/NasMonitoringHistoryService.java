package io.github.shhome.homehub.synology.history.service;

import io.github.shhome.homehub.synology.client.SynologySnmpClient;
import io.github.shhome.homehub.synology.history.dto.NasMonitoringHistoryResponse;
import io.github.shhome.homehub.synology.history.entity.NasMonitoringSnapshot;
import io.github.shhome.homehub.synology.history.repository.NasMonitoringSnapshotRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class NasMonitoringHistoryService {

    private static final int RETENTION_DAYS = 30;

    private final NasMonitoringSnapshotRepository snapshotRepository;
    private final Optional<SynologySnmpClient> synologySnmpClient;

    @Transactional(readOnly=true)
    public List<NasMonitoringHistoryResponse> getRecentHistory(int hours) {
        LocalDateTime end = LocalDateTime.now(ZoneOffset.UTC);
        LocalDateTime start = end.minusHours(hours);

        return snapshotRepository
                .findAllByCollectedAtBetweenOrderByCollectedAtAsc(start, end)
                .stream()
                .map(NasMonitoringHistoryResponse::from)
                .toList();
    }

    @Transactional
    public long deleteExpiredSnapshots() {
        LocalDateTime cutoff = LocalDateTime.now(ZoneOffset.UTC)
                .minusDays(RETENTION_DAYS);

        return snapshotRepository.deleteByCollectedAtBefore(cutoff);
    }

    public boolean collectSnapshot() {
        if (synologySnmpClient.isEmpty()) {
            return false;
        }

        var system = synologySnmpClient.get().getSystemData();
        Byte cpu = toValidPercent(system.cpuUsagePercent());
        Byte memory = toValidPercent(system.memoryUsagePercent());

        Integer rawTemperature = system.temperatureCelsius();
        Short temperature = rawTemperature != null
                && rawTemperature >= Short.MIN_VALUE
                && rawTemperature <= Short.MAX_VALUE
                ? rawTemperature.shortValue()
                : null;

        if (cpu == null && memory == null && temperature == null) {
            return false;
        }

        snapshotRepository.save(new NasMonitoringSnapshot(
                cpu,
                memory,
                temperature,
                LocalDateTime.now(ZoneOffset.UTC)
        ));
        return true;
    }

    private static Byte toValidPercent(Integer value) {
        return value != null && value >= 0 && value <= 100
                ? value.byteValue()
                : null;
    }
}
