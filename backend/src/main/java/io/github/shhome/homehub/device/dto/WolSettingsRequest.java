package io.github.shhome.homehub.device.dto;

import jakarta.validation.constraints.NotNull;

public record WolSettingsRequest(@NotNull Boolean enabled) {
}
