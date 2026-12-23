package io.github.shhome.homehub.database;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.jdbc.core.JdbcTemplate;

import static org.hamcrest.Matchers.hasItem;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class DatabaseSchemaIntegrationTest {

    private static final String TABLES = "/api/admin/database/tables";
    private static final String COLUMNS = TABLES + "/devices/columns";

    @Autowired
    private MockMvc mvc;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    void memberCannotListTablesOrColumns() throws Exception {
        var member = user("schema-test-member").roles("MEMBER");
        mvc.perform(get(TABLES).with(member)).andExpect(status().isForbidden());
        mvc.perform(get(COLUMNS).with(member)).andExpect(status().isForbidden());
    }

    @Test
    void adminCanListTablesAndColumns() throws Exception {
        var admin = user("schema-test-admin").roles("ADMIN");
        mvc.perform(get(TABLES).with(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasItem("devices")));
        mvc.perform(get(COLUMNS).with(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].name").value("id"))
                .andExpect(jsonPath("$[0].nullable").value(false));
        mvc.perform(get(TABLES + "/no_such_table/columns").with(admin))
                .andExpect(status().isNotFound());
    }

    @Test
    void adminCanNavigateRegisteredConnectionAndSchema() throws Exception {
        var admin = user("schema-test-admin").roles("ADMIN");
        var member = user("schema-test-member").roles("MEMBER");
        String schema = jdbcTemplate.queryForObject("SELECT DATABASE()", String.class);
        String connections = "/api/admin/database/connections";
        String schemas = connections + "/homehub/schemas";
        String tables = schemas + "/{schema}/tables";
        String columns = tables + "/{table}/columns";

        mvc.perform(get(connections).with(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value("homehub"));
        mvc.perform(get(schemas).with(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0]").value(schema));
        mvc.perform(get(tables, schema).with(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasItem("devices")));
        mvc.perform(get(columns, schema, "devices").with(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].name").value("id"));

        mvc.perform(get(connections + "/missing/schemas").with(admin)).andExpect(status().isNotFound());
        mvc.perform(get(tables, "no_such_schema").with(admin)).andExpect(status().isNotFound());
        mvc.perform(get(columns, schema, "no_such_table").with(admin)).andExpect(status().isNotFound());
        mvc.perform(get(columns, schema, "devices").with(member)).andExpect(status().isForbidden());
    }
}
