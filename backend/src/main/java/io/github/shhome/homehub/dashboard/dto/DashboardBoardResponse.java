package io.github.shhome.homehub.dashboard.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.util.List;

public record DashboardBoardResponse(
        @JsonInclude(JsonInclude.Include.ALWAYS)
        List<DashboardTile> tiles
) {
}