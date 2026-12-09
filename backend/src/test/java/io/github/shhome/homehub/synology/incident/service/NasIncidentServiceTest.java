package io.github.shhome.homehub.synology.incident.service;

import io.github.shhome.homehub.synology.incident.entity.NasIncident;
import io.github.shhome.homehub.synology.incident.repository.NasIncidentRepository;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.*;

class NasIncidentServiceTest {

    private static final LocalDateTime FIRST = LocalDateTime.of(2026, 12, 9, 8, 0);

    private final NasIncidentRepository repository = mock(NasIncidentRepository.class);
    private final NasIncidentService service = new NasIncidentService(repository);

    @Test
    void recordsFirstFailureTimeOnceAfterTwoConsecutiveFailures() {
        service.recordCheck(false, FIRST);
        verifyNoInteractions(repository);

        when(repository.findFirstByRecoveredAtIsNullOrderByDetectedAtDesc())
                .thenReturn(Optional.empty())
                .thenReturn(Optional.of(new NasIncident(FIRST)));

        service.recordCheck(false, FIRST.plusMinutes(1));
        service.recordCheck(false, FIRST.plusMinutes(2));

        var incident = ArgumentCaptor.forClass(NasIncident.class);
        verify(repository).save(incident.capture());
        assertEquals(FIRST, incident.getValue().getDetectedAt());
    }

    @Test
    void successfulCheckResetsUnconfirmedFailure() {
        service.recordCheck(false, FIRST);
        service.recordCheck(true, FIRST.plusMinutes(1));
        service.recordCheck(false, FIRST.plusMinutes(2));

        verify(repository, never()).save(any(NasIncident.class));
    }

    @Test
    void successfulCheckClosesPersistedIncident() {
        var incident = new NasIncident(FIRST);
        var recoveredAt = FIRST.plusMinutes(5);
        when(repository.findFirstByRecoveredAtIsNullOrderByDetectedAtDesc())
                .thenReturn(Optional.of(incident));

        service.recordCheck(true, recoveredAt);

        assertEquals(recoveredAt, incident.getRecoveredAt());
    }
}
