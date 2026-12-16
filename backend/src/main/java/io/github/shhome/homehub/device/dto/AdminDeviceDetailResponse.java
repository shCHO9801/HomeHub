package io.github.shhome.homehub.device.dto;

public record AdminDeviceDetailResponse(
        Long id,
        String name,
        String macAddress,
        String ownerUsername
) {
}
