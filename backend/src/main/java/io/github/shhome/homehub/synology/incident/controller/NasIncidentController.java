package io.github.shhome.homehub.synology.incident.controller;

import io.github.shhome.homehub.synology.incident.dto.NasIncidentResponse;
import io.github.shhome.homehub.synology.incident.service.NasIncidentService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/synology/incidents")
@RequiredArgsConstructor
public class NasIncidentController {

    private final NasIncidentService nasIncidentService;

    @GetMapping
    public List<NasIncidentResponse> getIncidents() {
        return nasIncidentService.getRecentIncidents();
    }
}