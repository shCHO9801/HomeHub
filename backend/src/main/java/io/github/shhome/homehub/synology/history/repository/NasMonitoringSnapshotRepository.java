package io.github.shhome.homehub.synology.history.repository;

import io.github.shhome.homehub.synology.history.entity.NasMonitoringSnapshot;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;

public interface NasMonitoringSnapshotRepository
        extends JpaRepository<NasMonitoringSnapshot, Long> {

    List<NasMonitoringSnapshot> findAllByCollectedAtBetweenOrderByCollectedAtAsc(
            LocalDateTime start,
            LocalDateTime end
    );

    long deleteByCollectedAtBefore(LocalDateTime cutoff);
}
