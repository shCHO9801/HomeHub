package io.github.shhome.homehub.user;

import io.github.shhome.homehub.user.entity.UserRole;
import io.github.shhome.homehub.user.repository.UserRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
@DisplayName("관리자 계정 생성 통합 테스트")
class AdminUserIntegrationTest {

    private static final String USERNAME = "admin-creation-test-member";
    private static final String PASSWORD = "test-pass1";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Test
    @DisplayName("10자 비밀번호로 생성한 일반 계정은 비밀번호를 해시로 저장한다")
    void adminCreatesMember() throws Exception {
        mockMvc.perform(post("/api/admin/users")
                        .with(user("test-admin").roles("ADMIN"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestBody(PASSWORD)))
                .andExpect(status().isCreated())
                .andExpect(content().string(""));

        var account = userRepository.findByUsername(USERNAME).orElseThrow();
        assertEquals(UserRole.MEMBER, account.getRole());
        assertNotEquals(PASSWORD, account.getPasswordHash());
        assertTrue(passwordEncoder.matches(PASSWORD, account.getPasswordHash()));
    }

    @Test
    @DisplayName("9자 비밀번호는 거절한다")
    void rejectsPasswordShorterThanTenCharacters() throws Exception {
        mockMvc.perform(post("/api/admin/users")
                        .with(user("test-admin").roles("ADMIN"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestBody("test-pass")))
                .andExpect(status().isBadRequest());

        assertFalse(userRepository.existsByUsername(USERNAME));
    }

    @Test
    @DisplayName("일반 계정은 유효한 CSRF 토큰으로도 계정을 만들 수 없다")
    void memberCannotCreateMember() throws Exception {
        mockMvc.perform(post("/api/admin/users")
                        .with(user("test-member").roles("MEMBER"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestBody(PASSWORD)))
                .andExpect(status().isForbidden());

        assertFalse(userRepository.existsByUsername(USERNAME));
    }

    @Test
    @DisplayName("글자 수 제한을 충족해도 UTF-8에서 72바이트를 넘는 비밀번호는 거절한다")
    void rejectsPasswordOverBcryptByteLimit() throws Exception {
        mockMvc.perform(post("/api/admin/users")
                        .with(user("test-admin").roles("ADMIN"))
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestBody("가".repeat(25))))
                .andExpect(status().isBadRequest());

        assertFalse(userRepository.existsByUsername(USERNAME));
    }

    private static String requestBody(String password) {
        return """
                {"username":"%s","password":"%s"}
                """.formatted(USERNAME, password);
    }
}
