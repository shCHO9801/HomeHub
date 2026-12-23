package io.github.shhome.homehub.database.dto;

public record DatabaseColumnResponse(
        String name,
        String type,
        boolean nullable
) {
}
