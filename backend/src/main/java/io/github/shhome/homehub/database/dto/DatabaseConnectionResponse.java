package io.github.shhome.homehub.database.dto;

public record DatabaseConnectionResponse(
        String id,
        String name,
        String engine
) {
}
