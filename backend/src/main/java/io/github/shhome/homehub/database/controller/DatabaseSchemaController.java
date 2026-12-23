package io.github.shhome.homehub.database.controller;

import io.github.shhome.homehub.database.dto.DatabaseColumnResponse;
import io.github.shhome.homehub.database.dto.DatabaseConnectionResponse;
import io.github.shhome.homehub.database.service.CalendarDatabaseSchemaService;
import io.github.shhome.homehub.database.service.DatabaseSchemaService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin/database")
@RequiredArgsConstructor
public class DatabaseSchemaController {

    private final DatabaseSchemaService schemaService;
    private final CalendarDatabaseSchemaService calendarSchemaService;

    @GetMapping("/tables")
    public List<String> getTables() {
        return schemaService.getTables();
    }

    @GetMapping("/tables/{tableName}/columns")
    public ResponseEntity<List<DatabaseColumnResponse>> getColumns(
            @PathVariable("tableName") String tableName
    ) {
        var columns = schemaService.getColumns(tableName);

        if (columns.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(columns);
    }

    @GetMapping("/connections")
    public List<DatabaseConnectionResponse> getConnections() {
        var homehub = new DatabaseConnectionResponse("homehub", "HomeHub", "MARIADB");

        if (!calendarSchemaService.isEnabled()) {
            return List.of(homehub);
        }

        return List.of(
                homehub,
                new DatabaseConnectionResponse("calendar", "캘린더", "POSTGRESQL")
        );
    }

    @GetMapping("/connections/{connectionId}/schemas")
    public ResponseEntity<List<String>> getSchemas(
            @PathVariable("connectionId") String connectionId
    ) {
        if (isCalendarConnection(connectionId)) {
            return ResponseEntity.ok(calendarSchemaService.getSchemas());
        }

        if (!"homehub".equals(connectionId)) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(List.of(schemaService.getCurrentSchema()));
    }

    @GetMapping("/connections/{connectionId}/schemas/{schemaName}/tables")
    public ResponseEntity<List<String>> getTablesForSchema(
            @PathVariable("connectionId") String connectionId,
            @PathVariable("schemaName") String schemaName
    ) {
        if (isCalendarConnection(connectionId)) {
            if (!calendarSchemaService.getSchemas().contains(schemaName)) {
                return ResponseEntity.notFound().build();
            }

            return ResponseEntity.ok(calendarSchemaService.getTables(schemaName));
        }

        if (!isHomeHubSchema(connectionId, schemaName)) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(schemaService.getTables());
    }

    @GetMapping("/connections/{connectionId}/schemas/{schemaName}/tables/{tableName}/columns")
    public ResponseEntity<List<DatabaseColumnResponse>> getColumnsForSchema(
            @PathVariable("connectionId") String connectionId,
            @PathVariable("schemaName") String schemaName,
            @PathVariable("tableName") String tableName
    ) {
        if (isCalendarConnection(connectionId)) {
            var columns = calendarSchemaService.getColumns(schemaName, tableName);

            if (columns.isEmpty()) {
                return ResponseEntity.notFound().build();
            }

            return ResponseEntity.ok(columns);
        }

        if (!isHomeHubSchema(connectionId, schemaName)) {
            return ResponseEntity.notFound().build();
        }

        return getColumns(tableName);
    }

    private boolean isHomeHubSchema(String connectionId, String schemaName) {
        return "homehub".equals(connectionId)
                && schemaName.equals(schemaService.getCurrentSchema());
    }

    private boolean isCalendarConnection(String connectionId) {
        return "calendar".equals(connectionId) && calendarSchemaService.isEnabled();
    }
}
