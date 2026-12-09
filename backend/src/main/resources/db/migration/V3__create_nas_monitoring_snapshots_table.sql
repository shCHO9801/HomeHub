CREATE TABLE nas_monitoring_snapshots
(
    id                   BIGINT      NOT NULL AUTO_INCREMENT PRIMARY KEY,
    cpu_usage_percent    TINYINT     NULL,
    memory_usage_percent TINYINT     NULL,
    temperature_celsius  SMALLINT    NULL,
    collected_at         DATETIME(6) NOT NULL,

    INDEX idx_nas_monitoring_snapshots_collected_at (collected_at)
);