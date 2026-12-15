package io.github.shhome.homehub.device.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record DeviceRegistrationRequest(
        @NotBlank
        @Size(max = 80)
        String name,

        @NotBlank
        @Pattern(regexp = "(?i)([0-9a-f]{2}:){5}[0-9a-f]{2}")
        String macAddress,

        @NotBlank
        @Size(max = 50)
        String ownerUsername
) {
}
