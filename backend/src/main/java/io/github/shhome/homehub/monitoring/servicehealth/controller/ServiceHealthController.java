package io.github.shhome.homehub.monitoring.servicehealth.controller;

import io.github.shhome.homehub.monitoring.servicehealth.dto.ServiceHealthResponse;
import io.github.shhome.homehub.monitoring.servicehealth.service.ServiceHealthService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/monitoring/services")
@RequiredArgsConstructor
public class ServiceHealthController {

    private final ServiceHealthService serviceHealthService;

    @GetMapping
    public ResponseEntity<List<ServiceHealthResponse>> getServices() {
        return ResponseEntity.ok(serviceHealthService.getServiceStatuses());
    }
}
