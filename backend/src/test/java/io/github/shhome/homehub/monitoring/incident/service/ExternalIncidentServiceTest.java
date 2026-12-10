package io.github.shhome.homehub.monitoring.incident.service;

import io.github.shhome.homehub.monitoring.incident.client.UptimeRobotClient;
import io.github.shhome.homehub.monitoring.incident.client.dto.UptimeRobotIncidentList;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

import java.time.OffsetDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class ExternalIncidentServiceTest {

    @Test
    void convertsOpenAndResolvedIncidents() throws Exception {
        var client = mock(UptimeRobotClient.class);
        var response = JsonMapper.builder().build().readValue("""
                {"data":[
                  {"id":"open","startedAt":"2026-12-10T10:00:00Z","resolvedAt":null},
                  {"id":"closed","startedAt":"2026-12-10T09:00:00Z","resolvedAt":"2026-12-10T09:05:00Z"}
                ]}
                """, UptimeRobotIncidentList.class);
        when(client.fetchIncidents()).thenReturn(response);

        var incidents = new ExternalIncidentService(Optional.of(client)).getRecentIncidents();

        assertEquals(2, incidents.size());
        assertEquals("open", incidents.getFirst().id());
        assertEquals(OffsetDateTime.parse("2026-12-10T10:00:00Z"), incidents.getFirst().detectedAt());
        assertNull(incidents.getFirst().recoveredAt());
        assertEquals("closed", incidents.getLast().id());
        assertEquals(OffsetDateTime.parse("2026-12-10T09:00:00Z"), incidents.getLast().detectedAt());
        assertEquals(OffsetDateTime.parse("2026-12-10T09:05:00Z"), incidents.getLast().recoveredAt());
    }
}
