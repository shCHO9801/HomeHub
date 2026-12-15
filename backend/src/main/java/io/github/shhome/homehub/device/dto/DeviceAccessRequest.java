package io.github.shhome.homehub.device.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record DeviceAccessRequest(
        @NotBlank
        @Size(max = 50)
        String username
) {
}