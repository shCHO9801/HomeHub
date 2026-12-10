package io.github.shhome.homehub.synology.incident.service;

import io.github.shhome.homehub.synology.incident.dto.NasIncidentResponse;
import io.github.shhome.homehub.synology.incident.entity.NasIncident;
import io.github.shhome.homehub.synology.incident.repository.NasIncidentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class NasIncidentService {

    private final NasIncidentRepository repository;

    private LocalDateTime firstFailureAt;

    @Transactional
    public void recordCheck(boolean reachable, LocalDateTime checkedAt) {
        if (reachable) {
            repository.findFirstByRecoveredAtIsNullOrderByDetectedAtDesc()
                    .ifPresent(incident -> incident.markRecovered(checkedAt));
            firstFailureAt = null;
            return;
        }

        if (firstFailureAt == null) {
            firstFailureAt = checkedAt;
            return;
        }

        if (repository.findFirstByRecoveredAtIsNullOrderByDetectedAtDesc().isEmpty()) {
            repository.save(new NasIncident(firstFailureAt));
        }
    }

    @Transactional(readOnly = true)
    public List<NasIncidentResponse> getRecentIncidents(LocalDateTime cutoff) {
        return repository.findByRecoveredAtIsNullOrRecoveredAtGreaterThanEqualOrderByDetectedAtDescIdDesc(cutoff)
                .stream()
                .map(NasIncidentResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<NasIncidentResponse> getAllIncidents() {
        return repository.findAllByOrderByDetectedAtDescIdDesc()
                .stream()
                .map(NasIncidentResponse::from)
                .toList();
    }
}