package io.github.shhome.homehub.dashboard.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record DashboardTile(
        @NotNull Type type,
        @Size(max = 80) String label,
        @Size(max = 2048) String url,
        @Positive Long deviceId,
        Widget widget,
        Integer cell,
        Integer width,
        Metric metric,
        Boolean inLibrary
) {
    public enum Type {
        LINK,
        DEVICE,
        WIDGET
    }

    public enum Metric {
        CPU, MEMORY, STORAGE
    }

    public enum Widget {
        SERVER, NAS, DOCKER, PORTS, SERVICES, INCIDENTS
    }
}
