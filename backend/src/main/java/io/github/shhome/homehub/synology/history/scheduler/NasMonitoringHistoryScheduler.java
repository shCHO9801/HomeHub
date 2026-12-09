package io.github.shhome.homehub.synology.history.scheduler;

import io.github.shhome.homehub.synology.history.service.NasMonitoringHistoryService;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.util.concurrent.TimeUnit;

@Component
@RequiredArgsConstructor
public class NasMonitoringHistoryScheduler {

    private final NasMonitoringHistoryService nasMonitoringHistoryService;

    @Scheduled(initialDelay = 1, fixedDelay = 5, timeUnit = TimeUnit.MINUTES)
    public void collectSnapshot() {
        nasMonitoringHistoryService.collectSnapshot();
    }

    @Scheduled(cron = "0 15 3 * * *", zone = "UTC")
    public void deleteExpiredSnapshots() {
        nasMonitoringHistoryService.deleteExpiredSnapshots();
    }
}
