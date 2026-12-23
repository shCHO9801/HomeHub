package io.github.shhome.homehub.database.service;

import io.github.shhome.homehub.database.dto.DatabaseColumnResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class DatabaseSchemaService {

    private final JdbcTemplate jdbcTemplate;

    public List<String> getTables() {
        return jdbcTemplate.queryForList("""
                SELECT TABLE_NAME
                FROM information_schema.TABLES
                WHERE TABLE_SCHEMA = DATABASE()
                  AND TABLE_TYPE = 'BASE TABLE'
                ORDER BY TABLE_NAME
                """, String.class);
    }

    public List<DatabaseColumnResponse> getColumns(String tableName) {
        return jdbcTemplate.query("""
                SELECT c.COLUMN_NAME, c.COLUMN_TYPE, c.IS_NULLABLE
                FROM information_schema.COLUMNS c
                JOIN information_schema.TABLES t
                  ON t.TABLE_SCHEMA = c.TABLE_SCHEMA
                 AND t.TABLE_NAME = c.TABLE_NAME
                WHERE c.TABLE_SCHEMA = DATABASE()
                  AND t.TABLE_TYPE = 'BASE TABLE'
                  AND c.TABLE_NAME = ?
                ORDER BY c.ORDINAL_POSITION
                """,
                (row, rowNumber) -> new DatabaseColumnResponse(
                        row.getString("COLUMN_NAME"),
                        row.getString("COLUMN_TYPE"),
                        "YES".equals(row.getString("IS_NULLABLE"))
                ),
                tableName
        );
    }

    public String getCurrentSchema() {
        return jdbcTemplate.queryForObject("SELECT DATABASE()", String.class);
    }
}