package io.github.shhome.homehub.monitoring.incident.service;

import io.github.shhome.homehub.monitoring.incident.client.UptimeRobotClient;
import io.github.shhome.homehub.monitoring.incident.dto.ExternalIncidentResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class ExternalIncidentService {

    private final Optional<UptimeRobotClient> uptimeRobotClient;

    public List<ExternalIncidentResponse> getRecentIncidents() throws IOException {
        if(uptimeRobotClient.isEmpty()) {
            return List.of();
        }

        try {
            var response = uptimeRobotClient.get().fetchIncidents();

            if(response == null || response.data() == null) {
                throw new IOException("UptimeRobot 장애 목록이 응답에 없습니다.");
            }

            return response.data().stream()
                    .map(incident -> {
                        var resolvedAt = incident.resolvedAt();

                        return new ExternalIncidentResponse(
                                incident.id(),
                                OffsetDateTime.parse(incident.startedAt().asString()),
                                resolvedAt == null || resolvedAt.isNull()
                                        ? null
                                        : OffsetDateTime.parse(resolvedAt.asString())
                        );
                    }).toList();
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new IOException("UptimeRobot 장애 이력 조회가 중단됐습니다.", exception);
        }
    }
}
