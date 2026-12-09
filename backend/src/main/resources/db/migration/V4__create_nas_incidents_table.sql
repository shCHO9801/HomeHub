CREATE TABLE nas_incidents
(
    id           BIGINT      NOT NULL AUTO_INCREMENT PRIMARY KEY,
    detected_at  DATETIME(6) NOT NULL,
    recovered_at DATETIME(6) NULL,

    INDEX idx_nas_incidents_detected_at (detected_at)
);