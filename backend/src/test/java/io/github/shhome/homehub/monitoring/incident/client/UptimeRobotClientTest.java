package io.github.shhome.homehub.monitoring.incident.client;

import io.github.shhome.homehub.monitoring.incident.client.dto.UptimeRobotIncidentList;
import io.github.shhome.homehub.monitoring.incident.config.UptimeRobotProperties;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentMatchers;
import tools.jackson.databind.json.JsonMapper;

import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class UptimeRobotClientTest {

    @Test
    @DisplayName("다음 페이지에 있는 외부 장애도 함께 반환한다")
    void combinesIncidentsFromBothPages() throws Exception {
        HttpClient httpClient = mock(HttpClient.class);
        when(httpClient.send(argThat(request -> request != null && request.uri().getQuery().equals("monitor_id=123&limit=50")),
                ArgumentMatchers.<HttpResponse.BodyHandler<String>>any()))
                .thenAnswer(invocation -> response("""
                        {"data":[{"id":"first"}],"nextLink":"/v3/incidents?monitor_id=123&limit=50&cursor=second"}
                        """));
        when(httpClient.send(argThat((HttpRequest request) -> request != null
                        && request.uri().getQuery().equals("monitor_id=123&limit=50&cursor=second")),
                ArgumentMatchers.<HttpResponse.BodyHandler<String>>any()))
                .thenAnswer(invocation -> response("""
                        {"data":[{"id":"second"}],"nextLink":null}
                        """));

        var client = new UptimeRobotClient(
                httpClient, new UptimeRobotProperties(true, "test-key", 123L), JsonMapper.builder().build());

        assertEquals(List.of("first", "second"), client.fetchIncidents().data().stream()
                .map(UptimeRobotIncidentList.Incident::id)
                .toList());
    }

    @SuppressWarnings("unchecked")
    private static HttpResponse<String> response(String body) {
        HttpResponse<String> response = mock(HttpResponse.class);
        when(response.statusCode()).thenReturn(200);
        when(response.body()).thenReturn(body);
        return response;
    }
}
