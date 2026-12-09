package io.github.shhome.homehub.synology.history.controller;

import io.github.shhome.homehub.synology.history.dto.NasMonitoringHistoryResponse;
import io.github.shhome.homehub.synology.history.service.NasMonitoringHistoryService;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/synology/history")
@RequiredArgsConstructor
public class NasMonitoringHistoryController {

    private final NasMonitoringHistoryService nasMonitoringHistoryService;

    @GetMapping
    public List<NasMonitoringHistoryResponse> getHistory(
            @RequestParam(name = "hours", defaultValue = "24")
            @Min(1) @Max(720) int hours
    ) {
        return nasMonitoringHistoryService.getRecentHistory(hours);
    }
}
