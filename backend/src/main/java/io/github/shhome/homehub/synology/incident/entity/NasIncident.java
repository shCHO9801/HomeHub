package io.github.shhome.homehub.synology.incident.entity;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Getter
@Table(name = "nas_incidents")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class NasIncident {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "detected_at", nullable = false, updatable = false)
    private LocalDateTime detectedAt;

    @Column(name = "recovered_at")
    private LocalDateTime recoveredAt;

    public NasIncident(LocalDateTime detectedAt) {
        this.detectedAt = detectedAt;
    }

    public void markRecovered(LocalDateTime recoveredAt) {
        if (this.recoveredAt == null) {
            this.recoveredAt = recoveredAt;
        }
    }
}