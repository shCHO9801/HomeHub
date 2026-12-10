package io.github.shhome.homehub.synology.incident.repository;

import io.github.shhome.homehub.synology.incident.entity.NasIncident;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface NasIncidentRepository extends JpaRepository<NasIncident, Long> {

    Optional<NasIncident> findFirstByRecoveredAtIsNullOrderByDetectedAtDesc();

    List<NasIncident> findTop50ByOrderByDetectedAtDescIdDesc();

    List<NasIncident> findByRecoveredAtIsNullOrRecoveredAtGreaterThanEqualOrderByDetectedAtDescIdDesc(
            LocalDateTime cutoff
    );

    List<NasIncident> findAllByOrderByDetectedAtDescIdDesc();
}