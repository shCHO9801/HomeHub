package io.github.shhome.homehub.device;

import io.github.shhome.homehub.monitoring.client.HostAgentClient;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClientException;

import java.util.Set;

import static io.github.shhome.homehub.common.exception.ErrorCode.DEVICE_NOT_FOUND;
import static io.github.shhome.homehub.common.exception.ErrorCode.DEVICE_WOL_DISABLED;
import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.hasItem;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@DisplayName("장비 접근 권한 통합 테스트")
class DeviceIntegrationTest {

    private static final String REGISTRATION_REQUEST = """
            {"name":"테스트 PC","macAddress":"02:00:00:00:00:0c","ownerUsername":"device-test-owner"}
            """;

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private EntityManager entityManager;

    @MockitoBean
    private HostAgentClient hostAgentClient;

    @Test
    @Transactional
    @DisplayName("관리자만 명시적인 값으로 장비의 WOL 설정을 변경한다")
    void onlyAdminCanChangeWolSettings() throws Exception {
        jdbc.update("""
                INSERT INTO users (username, password_hash, role)
                VALUES ('wol-settings-owner', 'unused', 'MEMBER')
                """);
        String macAddress = "02:00:00:00:00:0D";
        jdbc.update("""
                INSERT INTO devices (name, mac_address, owner_user_id)
                SELECT 'WOL 설정 테스트 PC', ?, id FROM users WHERE username = 'wol-settings-owner'
                """, macAddress);
        Long deviceId = jdbc.queryForObject(
                "SELECT id FROM devices WHERE mac_address = ?", Long.class, macAddress);
        String setting = "SELECT wol_enabled FROM devices WHERE id = ?";
        String endpoint = "/api/admin/devices/{deviceId}/wol";

        mockMvc.perform(patch(endpoint, deviceId)
                        .with(user("device-test-admin").roles("ADMIN"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"enabled":true}
                                """))
                .andExpect(status().isNoContent());
        entityManager.flush();
        assertEquals(Boolean.TRUE, jdbc.queryForObject(setting, Boolean.class, deviceId));

        mockMvc.perform(patch(endpoint, deviceId)
                        .with(user("wol-settings-owner").roles("MEMBER"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"enabled":false}
                                """))
                .andExpect(status().isForbidden());
        mockMvc.perform(patch(endpoint, deviceId)
                        .with(user("device-test-admin").roles("ADMIN"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest());
        entityManager.flush();
        assertEquals(Boolean.TRUE, jdbc.queryForObject(setting, Boolean.class, deviceId));

        mockMvc.perform(patch(endpoint, deviceId)
                        .with(user("device-test-admin").roles("ADMIN"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"enabled":false}
                                """))
                .andExpect(status().isNoContent());
        entityManager.flush();
        assertEquals(Boolean.FALSE, jdbc.queryForObject(setting, Boolean.class, deviceId));
    }

    @Test
    @Transactional
    @DisplayName("관리자가 장비를 등록하면 지정한 소유자가 조회할 수 있다")
    void adminRegistersDeviceForOwner() throws Exception {
        jdbc.update("""
                INSERT INTO users (username, password_hash, role)
                VALUES ('device-test-owner', 'unused', 'MEMBER')
                """);

        mockMvc.perform(post("/api/devices")
                        .with(user("device-test-admin").roles("ADMIN"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(REGISTRATION_REQUEST))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.name").value("테스트 PC"));

        when(hostAgentClient.getRespondingMacAddresses()).thenThrow(new RestClientException("test outage"));
        mockMvc.perform(get("/api/devices").with(user("device-test-owner").roles("MEMBER")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].name", containsInAnyOrder("테스트 PC")))
                .andExpect(jsonPath("$[0].status").value("UNKNOWN"));

        mockMvc.perform(get("/api/admin/devices").with(user("device-test-admin").roles("ADMIN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].name", hasItem("테스트 PC")))
                .andExpect(jsonPath("$[*].macAddress").isEmpty());

        mockMvc.perform(post("/api/devices")
                        .with(user("device-test-admin").roles("ADMIN"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(REGISTRATION_REQUEST))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("DEVICE_409_02"));
    }

    @Test
    @DisplayName("일반 계정은 관리자용 전체 장비 목록을 조회할 수 없다")
    void memberCannotListAllDevices() throws Exception {
        mockMvc.perform(get("/api/admin/devices").with(user("device-test-member").roles("MEMBER")))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("일반 계정은 유효한 CSRF 토큰으로도 장비를 등록할 수 없다")
    void memberCannotRegisterDevice() throws Exception {
        mockMvc.perform(post("/api/devices")
                        .with(user("device-test-member").roles("MEMBER"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(REGISTRATION_REQUEST))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("일반 계정은 유효한 CSRF 토큰으로도 장비 접근 권한을 부여할 수 없다")
    void memberCannotGrantDeviceAccess() throws Exception {
        mockMvc.perform(post("/api/devices/{deviceId}/access", 1)
                        .with(user("device-test-a").roles("MEMBER"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"username":"device-test-b"}
                                """))
                .andExpect(status().isForbidden());
    }

    @Test
    @Transactional
    @DisplayName("소유하거나 공유받은 장비만 조회하고 WOL이 허용된 장비만 켠다")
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
        jdbc.update("UPDATE devices SET wol_enabled = TRUE WHERE mac_address = ?", "02:00:00:00:00:0A");
        when(hostAgentClient.getRespondingMacAddresses()).thenReturn(Set.of("02:00:00:00:00:0A"));
        mockMvc.perform(get("/api/devices").with(user("device-test-b").roles("MEMBER")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].name", containsInAnyOrder("B방 PC")))
                .andExpect(jsonPath("$[0].status").value("OFFLINE"));

        Long deviceId = jdbc.queryForObject(
                "SELECT id FROM devices WHERE mac_address = ?", Long.class, "02:00:00:00:00:0A"
        );
        mockMvc.perform(post("/api/devices/{deviceId}/wake", deviceId)
                        .with(user("device-test-b").roles("MEMBER"))
                        .with(csrf()))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value(DEVICE_NOT_FOUND.getCode()));

        Long disabledDeviceId = jdbc.queryForObject(
                "SELECT id FROM devices WHERE mac_address = ?", Long.class, "02:00:00:00:00:0B"
        );
        mockMvc.perform(post("/api/devices/{deviceId}/wake", disabledDeviceId)
                        .with(user("device-test-b").roles("MEMBER"))
                        .with(csrf()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value(DEVICE_WOL_DISABLED.getCode()));

        mockMvc.perform(post("/api/devices/{deviceId}/wake", deviceId)
                        .with(user("device-test-a").roles("MEMBER")))
                .andExpect(status().isForbidden());

        verify(hostAgentClient, never()).wake(anyString());

        mockMvc.perform(post("/api/devices/{deviceId}/wake", deviceId)
                        .with(user("device-test-a").roles("MEMBER"))
                        .with(csrf()))
                .andExpect(status().isNoContent());

        var grant = post("/api/devices/{deviceId}/access", deviceId)
                .with(user("device-test-admin").roles("ADMIN"))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"username":"device-test-b"}
                        """);
        mockMvc.perform(grant).andExpect(status().isNoContent());
        mockMvc.perform(grant).andExpect(status().isNoContent());
        mockMvc.perform(post("/api/devices/{deviceId}/wake", deviceId)
                        .with(user("device-test-b").roles("MEMBER"))
                        .with(csrf()))
                .andExpect(status().isNoContent());
        verify(hostAgentClient, times(2)).wake("02:00:00:00:00:0A");

        mockMvc.perform(get("/api/devices").with(user("device-test-a").roles("MEMBER")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].name", containsInAnyOrder("A방 PC")))
                .andExpect(jsonPath("$[0].status").value("ONLINE"))
                .andExpect(jsonPath("$[*].macAddress").isEmpty());

        mockMvc.perform(get("/api/devices").with(user("device-test-b").roles("MEMBER")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].name", containsInAnyOrder("A방 PC", "B방 PC")))
                .andExpect(jsonPath("$[*].macAddress").isEmpty());
    }
}
