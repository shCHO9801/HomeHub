package io.github.shhome.homehub.synology.history.service;

import io.github.shhome.homehub.synology.client.SynologySnmpClient;
import io.github.shhome.homehub.synology.client.dto.SnmpSystemData;
import io.github.shhome.homehub.synology.history.entity.NasMonitoringSnapshot;
import io.github.shhome.homehub.synology.history.repository.NasMonitoringSnapshotRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class NasMonitoringHistoryServiceTest {

    private final NasMonitoringSnapshotRepository repository =
            mock(NasMonitoringSnapshotRepository.class);
    private final SynologySnmpClient client = mock(SynologySnmpClient.class);
    private final NasMonitoringHistoryService service =
            new NasMonitoringHistoryService(repository, Optional.of(client));

    @Test
    @DisplayName("최근 24시간 범위로 NAS 이력을 조회한다")
    void queriesLast24Hours() {
        var start = ArgumentCaptor.forClass(LocalDateTime.class);
        var end = ArgumentCaptor.forClass(LocalDateTime.class);

        assertTrue(service.getRecentHistory(24).isEmpty());

        verify(repository).findAllByCollectedAtBetweenOrderByCollectedAtAsc(
                start.capture(), end.capture()
        );
        assertEquals(Duration.ofHours(24), Duration.between(start.getValue(), end.getValue()));
    }

    @Test
    @DisplayName("CPU 0%는 저장하고 수집하지 못한 메모리는 비워 둔다")
    void savesPartialSnapshot() {
        when(client.getSystemData()).thenReturn(new SnmpSystemData(0, null, 32));
        var snapshot = ArgumentCaptor.forClass(NasMonitoringSnapshot.class);

        assertTrue(service.collectSnapshot());

        verify(repository).save(snapshot.capture());
        assertEquals(Byte.valueOf((byte) 0), snapshot.getValue().getCpuUsagePercent());
        assertNull(snapshot.getValue().getMemoryUsagePercent());
        assertEquals(Short.valueOf((short) 32), snapshot.getValue().getTemperatureCelsius());
    }

    @Test
    @DisplayName("세 지표를 모두 수집하지 못하면 저장하지 않는다")
    void skipsMissingMetrics() {
        when(client.getSystemData()).thenReturn(new SnmpSystemData(null, null, null));

        assertFalse(service.collectSnapshot());

        verifyNoInteractions(repository);
    }
}
