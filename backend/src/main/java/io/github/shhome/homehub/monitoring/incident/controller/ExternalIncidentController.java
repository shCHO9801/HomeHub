package io.github.shhome.homehub.monitoring.incident.controller;

import io.github.shhome.homehub.monitoring.incident.dto.ExternalIncidentResponse;
import io.github.shhome.homehub.monitoring.incident.service.ExternalIncidentService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;
import java.time.format.DateTimeParseException;
import java.util.List;

@RestController
@RequiredArgsConstructor
public class ExternalIncidentController {

    private final ExternalIncidentService externalIncidentService;

    @GetMapping("/api/monitoring/incidents/external")
    public ResponseEntity<List<ExternalIncidentResponse>> getIncidents() {
        try {
            return ResponseEntity.ok(externalIncidentService.getRecentIncidents());
        } catch (IOException | DateTimeParseException exception) {
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY).build();
        }
    }
}