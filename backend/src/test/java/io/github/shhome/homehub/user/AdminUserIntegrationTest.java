package io.github.shhome.homehub.user;

import io.github.shhome.homehub.user.entity.User;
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

import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
@DisplayName("관리자 계정 관리 통합 테스트")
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
    @DisplayName("관리자용 계정 목록에는 활성 계정의 로그인 이름만 포함된다")
    void adminListsOnlyEnabledUsernames() throws Exception {
        var enabled = User.of("picker-test-enabled", "unused", UserRole.MEMBER);
        var disabled = User.of("picker-test-disabled", "unused", UserRole.MEMBER);
        disabled.disable();
        userRepository.save(enabled);
        userRepository.save(disabled);

        mockMvc.perform(get("/api/admin/users").with(user("test-admin").roles("ADMIN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasItem("picker-test-enabled")))
                .andExpect(jsonPath("$", not(hasItem("picker-test-disabled"))))
                .andExpect(jsonPath("$[*].passwordHash").isEmpty());
    }

    @Test
    @DisplayName("일반 계정은 관리자용 계정 목록을 조회할 수 없다")
    void memberCannotListUsernames() throws Exception {
        mockMvc.perform(get("/api/admin/users").with(user("test-member").roles("MEMBER")))
                .andExpect(status().isForbidden());
    }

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
