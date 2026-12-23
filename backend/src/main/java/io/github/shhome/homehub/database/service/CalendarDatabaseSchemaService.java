package io.github.shhome.homehub.database.service;

import io.github.shhome.homehub.database.config.CalendarDatabaseProperties;
import io.github.shhome.homehub.database.dto.DatabaseColumnResponse;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class CalendarDatabaseSchemaService {

    private final CalendarDatabaseProperties properties;
    private final JdbcTemplate jdbcTemplate;

    public CalendarDatabaseSchemaService(CalendarDatabaseProperties properties) {
        this.properties = properties;

        var dataSource = new DriverManagerDataSource(
                properties.url(),
                properties.username(),
                properties.password()
        );

        this.jdbcTemplate = new JdbcTemplate(dataSource);
        this.jdbcTemplate.setQueryTimeout(3);
    }

    public boolean isEnabled() {
        return properties.enabled();
    }

    public List<String> getSchemas() {
        return jdbcTemplate.queryForList("""
            SELECT schema_name
            FROM information_schema.schemata
            WHERE schema_name <> 'information_schema'
              AND left(schema_name, 3) <> 'pg_'
            ORDER BY schema_name
            """, String.class);
    }

    public List<String> getTables(String schemaName) {
        return jdbcTemplate.queryForList("""
            SELECT table_name
            FROM information_schema.tables
            WHERE table_schema = ?
              AND table_schema <> 'information_schema'
              AND left(table_schema, 3) <> 'pg_'
              AND table_type = 'BASE TABLE'
            ORDER BY table_name
            """, String.class, schemaName);
    }

    public List<DatabaseColumnResponse> getColumns(String schemaName, String tableName) {
        return jdbcTemplate.query("""
            SELECT c.column_name, c.data_type, c.is_nullable
            FROM information_schema.columns c
            JOIN information_schema.tables t
              ON t.table_catalog = c.table_catalog
             AND t.table_schema = c.table_schema
             AND t.table_name = c.table_name
            WHERE c.table_schema = ?
              AND c.table_name = ?
              AND c.table_schema <> 'information_schema'
              AND left(c.table_schema, 3) <> 'pg_'
              AND t.table_type = 'BASE TABLE'
            ORDER BY c.ordinal_position
            """,
                (row, rowNumber) -> new DatabaseColumnResponse(
                        row.getString("column_name"),
                        row.getString("data_type"),
                        "YES".equals(row.getString("is_nullable"))
                ),
                schemaName,
                tableName
        );
    }
}
