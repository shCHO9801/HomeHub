package io.github.shhome.homehub.dashboard.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record SaveDashboardBoardRequest(
        @NotNull
        @Size(max = 50)
        List<@NotNull @Valid DashboardTile> tiles
) {
}
