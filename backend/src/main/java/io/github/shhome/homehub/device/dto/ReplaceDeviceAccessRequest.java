package io.github.shhome.homehub.device.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.util.List;

public record ReplaceDeviceAccessRequest(
        @NotNull List<@NotNull @Positive Long> deviceIds
) {
}
