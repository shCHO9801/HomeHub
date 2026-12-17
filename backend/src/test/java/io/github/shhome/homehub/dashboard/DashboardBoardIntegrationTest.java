package io.github.shhome.homehub.dashboard;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class DashboardBoardIntegrationTest {
    private static final String BOARD = "/api/dashboard/board";

    @Autowired
    private MockMvc mvc;

    @Autowired
    private JdbcTemplate jdbc;

    @Test
    void keepsCoordinatesAndRejectsOverlapWithoutChangingEitherAccountsBoard() throws Exception {
        jdbc.update("""
                INSERT INTO users (username, password_hash, role)
                VALUES ('board-layout-a', 'unused', 'MEMBER'), ('board-layout-b', 'unused', 'MEMBER')
                """);
        var first = user("board-layout-a").roles("MEMBER");
        var second = user("board-layout-b").roles("MEMBER");

        mvc.perform(put(BOARD).with(first).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"tiles":[{"type":"WIDGET","widget":"NAS","cell":4,"width":4},
                                  {"type":"LINK","label":"Docs","url":"https://example.com","cell":13,"width":2}]}
                                """))
                .andExpect(status().isNoContent());

        mvc.perform(get(BOARD).with(first))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.tiles[0].cell").value(4))
                .andExpect(jsonPath("$.tiles[1].cell").value(13))
                .andExpect(jsonPath("$.tiles[1].width").value(2));
        mvc.perform(get(BOARD).with(second))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.tiles").value(org.hamcrest.Matchers.nullValue()));

        mvc.perform(put(BOARD).with(first).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"tiles":[{"type":"WIDGET","widget":"NAS","cell":4,"width":4},
                                  {"type":"WIDGET","widget":"PORTS","cell":7,"width":1}]}
                                """))
                .andExpect(status().isBadRequest());
        mvc.perform(get(BOARD).with(first))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.tiles[1].cell").value(13));
    }

    @Test
    void savesIndependentResourceWidgetsAndKeepsUnplacedLinksInLibrary() throws Exception {
        jdbc.update("""
                INSERT INTO users (username, password_hash, role)
                VALUES ('board-widget-library', 'unused', 'MEMBER')
                """);
        var member = user("board-widget-library").roles("MEMBER");

        mvc.perform(put(BOARD).with(member).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"tiles":[{"type":"WIDGET","widget":"NAS","metric":"CPU","cell":0,"width":1},
                                  {"type":"WIDGET","widget":"NAS","metric":"MEMORY","cell":2,"width":1},
                                  {"type":"LINK","label":"Docs","url":"https://example.com","inLibrary":true},
                                  {"type":"WIDGET","widget":"SERVICES","cell":3,"width":1}]}
                                """))
                .andExpect(status().isNoContent());

        mvc.perform(get(BOARD).with(member))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.tiles[0].metric").value("CPU"))
                .andExpect(jsonPath("$.tiles[1].cell").value(2))
                .andExpect(jsonPath("$.tiles[2].inLibrary").value(true))
                .andExpect(jsonPath("$.tiles[2].cell").doesNotExist())
                .andExpect(jsonPath("$.tiles[3].width").value(1));
    }
}
