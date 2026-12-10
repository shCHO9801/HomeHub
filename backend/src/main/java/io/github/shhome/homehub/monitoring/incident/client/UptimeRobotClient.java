package io.github.shhome.homehub.monitoring.incident.client;

import io.github.shhome.homehub.monitoring.incident.client.dto.UptimeRobotIncidentList;
import io.github.shhome.homehub.monitoring.incident.config.UptimeRobotProperties;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

@Component
@ConditionalOnProperty(
        prefix = "homehub.monitoring.uptime-robot",
        name = "enabled",
        havingValue = "true"
)
public class UptimeRobotClient {

    private final HttpClient httpClient;
    private final UptimeRobotProperties properties;
    private final ObjectMapper objectMapper;

    public UptimeRobotClient(
            @Qualifier("uptimeRobotHttpClient") HttpClient httpClient,
            UptimeRobotProperties properties,
            ObjectMapper objectMapper
    ) {
        this.httpClient = httpClient;
        this.properties = properties;
        this.objectMapper = objectMapper;
    }

    public UptimeRobotIncidentList fetchIncidents() throws IOException, InterruptedException {
        var monitorId = properties.monitorId();
        var apiKey = properties.apiKey();

        if (monitorId == null || monitorId <= 0 || apiKey == null || apiKey.isBlank()) {
            throw new IllegalStateException("UptimeRobot 연동 설정을 확인해 주세요.");
        }

        var uri = URI.create(
                "https://api.uptimerobot.com/v3/incidents?monitor_id="
                        + monitorId + "&limit=50"
        );
        var request = HttpRequest.newBuilder(uri)
                .timeout(Duration.ofSeconds(5))
                .header("Authorization", "Bearer " + apiKey)
                .header("Accept", "application/json")
                .GET()
                .build();

        var response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());

        if (response.statusCode() != 200) {
            throw new IOException("UptimeRobot 이력 조회 실패. HTTP " + response.statusCode());
        }

        return objectMapper.readValue(response.body(), UptimeRobotIncidentList.class);
    }
}