package io.github.shhome.homehub.agent.wol;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Arrays;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = "AGENT_TOKEN=test-agent-token")
@AutoConfigureMockMvc
@DisplayName("에이전트 Wake-on-LAN 통합 테스트")
class WakeOnLanIntegrationTest {

    private static final String MAC = "02:00:00:00:00:01";
    private static final String BODY = """
            {"macAddress":"%s"}
            """.formatted(MAC);

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private WakeOnLanSender sender;

    @Test
    @DisplayName("올바른 토큰과 MAC 주소로 전송을 요청할 수 있다")
    void validRequestCallsSender() throws Exception {
        mockMvc.perform(post("/api/agent/wol")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer test-agent-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(BODY))
                .andExpect(status().isNoContent());

        verify(sender).send(MAC);
    }

    @Test
    @DisplayName("토큰이 없으면 전송하지 않는다")
    void missingTokenDoesNotCallSender() throws Exception {
        mockMvc.perform(post("/api/agent/wol")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(BODY))
                .andExpect(status().isUnauthorized());

        verifyNoInteractions(sender);
    }

    @Test
    @DisplayName("MAC 주소 형식이 틀리면 전송하지 않는다")
    void invalidMacDoesNotCallSender() throws Exception {
        mockMvc.perform(post("/api/agent/wol")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer test-agent-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"macAddress":"02:00:00"}
                                """))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(sender);
    }

    @Test
    @DisplayName("매직 패킷은 FF 6바이트 뒤에 MAC 주소를 16회 반복한다")
    void packetContainsExpectedBytes() {
        byte[] packet = WakeOnLanPacket.fromMacAddress(MAC);
        byte[] expectedMac = {2, 0, 0, 0, 0, 1};
        byte[] prefix = new byte[6];
        Arrays.fill(prefix, (byte) 0xFF);

        assertEquals(102, packet.length);
        assertArrayEquals(prefix, Arrays.copyOfRange(packet, 0, prefix.length));
        for (int offset = prefix.length; offset < packet.length; offset += expectedMac.length) {
            assertArrayEquals(expectedMac, Arrays.copyOfRange(packet, offset, offset + expectedMac.length));
        }
    }
}
