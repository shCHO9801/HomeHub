package io.github.shhome.homehub.device;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@DisplayName("장비 접근 권한 통합 테스트")
class DeviceIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbc;

    @Test
    @Transactional
    @DisplayName("A는 자기 장비만 조회하고 B는 공유받은 장비까지 조회한다")
    void listsOwnedAndSharedDevicesForEachAccount() throws Exception {
        jdbc.update("""
                INSERT INTO users (username, password_hash, role)
                VALUES ('device-test-a', 'unused', 'MEMBER'),
                       ('device-test-b', 'unused', 'MEMBER')
                """);
        jdbc.update("""
                INSERT INTO devices (name, mac_address, owner_user_id)
                SELECT 'A방 PC', '02:00:00:00:00:0A', id FROM users WHERE username = 'device-test-a'
                UNION ALL
                SELECT 'B방 PC', '02:00:00:00:00:0B', id FROM users WHERE username = 'device-test-b'
                """);
        jdbc.update("""
                INSERT INTO device_access (device_id, user_id)
                SELECT d.id, u.id FROM devices d CROSS JOIN users u
                WHERE d.mac_address = '02:00:00:00:00:0A' AND u.username = 'device-test-b'
                """);

        mockMvc.perform(get("/api/devices").with(user("device-test-a").roles("MEMBER")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].name", containsInAnyOrder("A방 PC")))
                .andExpect(jsonPath("$[*].macAddress").isEmpty());

        mockMvc.perform(get("/api/devices").with(user("device-test-b").roles("MEMBER")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].name", containsInAnyOrder("A방 PC", "B방 PC")))
                .andExpect(jsonPath("$[*].macAddress").isEmpty());
    }
}
