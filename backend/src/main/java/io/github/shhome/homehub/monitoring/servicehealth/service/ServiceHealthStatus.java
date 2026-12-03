package io.github.shhome.homehub.monitoring.servicehealth.service;

public enum ServiceHealthStatus {
    AVAILABLE,
    DEGRADED,
    UNAVAILABLE;

    public static ServiceHealthStatus from(
            ServiceHealthChecker.CheckResult result
    ) {
        Integer statusCode = result.statusCode();
        Long responseTimeMillis = result.responseTimeMillis();

        if(statusCode == null || statusCode < 200 || statusCode >= 300
        || responseTimeMillis == null) {
            return UNAVAILABLE;
        }

        return responseTimeMillis > 1_000 ? DEGRADED : AVAILABLE;
    }
}
