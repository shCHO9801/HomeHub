package io.github.shhome.homehub.synology.incident;

import io.github.shhome.homehub.synology.incident.entity.NasIncident;
import io.github.shhome.homehub.synology.incident.repository.NasIncidentRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.ZoneOffset;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@DisplayName("NAS 장애 이력 통합 테스트")
class NasIncidentIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private NasIncidentRepository repository;

    @Test
    @Transactional
    @WithMockUser(roles = "MEMBER")
    @DisplayName("이틀 전에 복구된 장애는 7일 조회에만 표시된다")
    void includesOlderIncidentOnlyInLongerRange() throws Exception {
        LocalDateTime recoveredAt = LocalDateTime.now(ZoneOffset.UTC).minusDays(2);
        NasIncident incident = new NasIncident(recoveredAt.minusHours(1));
        incident.markRecovered(recoveredAt);
        Long incidentId = repository.saveAndFlush(incident).getId();

        mockMvc.perform(get("/api/synology/incidents").param("hours", "24"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id == %d)]", incidentId).isEmpty());

        mockMvc.perform(get("/api/synology/incidents").param("hours", "168"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id == %d)]", incidentId).isNotEmpty());
    }
}
