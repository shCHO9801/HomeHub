package io.github.shhome.homehub.synology.incident.controller;

import io.github.shhome.homehub.synology.incident.dto.NasIncidentResponse;
import io.github.shhome.homehub.synology.incident.service.NasIncidentService;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;

@RestController
@RequestMapping("/api/synology/incidents")
@RequiredArgsConstructor
public class NasIncidentController {

    private final NasIncidentService nasIncidentService;

    @GetMapping
    public List<NasIncidentResponse> getIncidents(
            @RequestParam(defaultValue = "24")
            @Min(1)
            @Max(720)
            int hours
    ) {
        LocalDateTime cutoff = LocalDateTime.now(ZoneOffset.UTC).minusHours(hours);
        return nasIncidentService.getRecentIncidents(cutoff);
    }

    @GetMapping("/all")
    public List<NasIncidentResponse> getAllIncidents() {
        return nasIncidentService.getAllIncidents();
    }
}