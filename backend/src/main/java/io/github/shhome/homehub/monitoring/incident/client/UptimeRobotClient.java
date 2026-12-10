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
import java.util.ArrayList;
import java.util.HashSet;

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

        var incidents = new ArrayList<UptimeRobotIncidentList.Incident>();
        var visited = new HashSet<URI>();
        URI pageUri = uri;

        while (visited.add(pageUri)) {
            var page = fetchPage(pageUri, apiKey);
            if (page == null || page.data() == null) {
                throw new IOException("UptimeRobot 장애 목록이 응답에 없습니다.");
            }
            incidents.addAll(page.data());

            if (page.nextLink() == null || page.nextLink().isBlank()) {
                return new UptimeRobotIncidentList(incidents, null);
            }

            pageUri = uri.resolve(page.nextLink());
            if (!"https".equalsIgnoreCase(pageUri.getScheme())
                    || !"api.uptimerobot.com".equalsIgnoreCase(pageUri.getHost())
                    || (pageUri.getPort() != -1 && pageUri.getPort() != 443)
                    || pageUri.getUserInfo() != null
                    || !"/v3/incidents".equals(pageUri.getPath())) {
                throw new IOException("UptimeRobot 다음 페이지 주소가 올바르지 않습니다.");
            }
        }

        throw new IOException("UptimeRobot 다음 페이지 주소가 반복되었습니다.");
    }

    private UptimeRobotIncidentList fetchPage(URI uri, String apiKey)
            throws IOException, InterruptedException {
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
