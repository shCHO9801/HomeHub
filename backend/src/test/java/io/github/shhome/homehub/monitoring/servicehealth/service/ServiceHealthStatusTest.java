package io.github.shhome.homehub.monitoring.servicehealth.service;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

class ServiceHealthStatusTest {

    @Test
    @DisplayName("성공 응답은 정확히 1초까지 정상으로 판정한다")
    void availableAtThreshold() {
        var result = new ServiceHealthChecker.CheckResult(200, 1_000L);

        assertEquals(ServiceHealthStatus.AVAILABLE, ServiceHealthStatus.from(result));
    }

    @Test
    @DisplayName("성공 응답이 1초를 넘으면 느림으로 판정한다")
    void degradedAboveThreshold() {
        var result = new ServiceHealthChecker.CheckResult(200, 1_001L);

        assertEquals(ServiceHealthStatus.DEGRADED, ServiceHealthStatus.from(result));
    }

    @Test
    @DisplayName("HTTP 503 응답은 사용 불가로 판정한다")
    void unavailableForHttpError() {
        var result = new ServiceHealthChecker.CheckResult(503, 33L);

        assertEquals(ServiceHealthStatus.UNAVAILABLE, ServiceHealthStatus.from(result));
    }

    @Test
    @DisplayName("응답을 받지 못하면 사용 불가로 판정한다")
    void unavailableWithoutResponse() {
        var result = new ServiceHealthChecker.CheckResult(null, null);

        assertEquals(ServiceHealthStatus.UNAVAILABLE, ServiceHealthStatus.from(result));
    }
}