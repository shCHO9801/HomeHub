package io.github.shhome.homehub.synology.history.entity;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Getter
@Table(name = "nas_monitoring_snapshots")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class NasMonitoringSnapshot {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "cpu_usage_percent")
    private Byte cpuUsagePercent;

    @Column(name = "memory_usage_percent")
    private Byte memoryUsagePercent;

    @Column(name = "temperature_celsius")
    private Short temperatureCelsius;

    @Column(name = "collected_at", nullable = false, updatable = false)
    private LocalDateTime collectedAt;

    public NasMonitoringSnapshot(
            Byte cpuUsagePercent,
            Byte memoryUsagePercent,
            Short temperatureCelsius,
            LocalDateTime collectedAt
    ) {
        this.cpuUsagePercent = cpuUsagePercent;
        this.memoryUsagePercent = memoryUsagePercent;
        this.temperatureCelsius = temperatureCelsius;
        this.collectedAt = collectedAt;
    }
}
