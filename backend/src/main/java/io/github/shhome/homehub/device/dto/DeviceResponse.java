package io.github.shhome.homehub.device.dto;

import io.github.shhome.homehub.device.entity.Device;

public record DeviceResponse(
        Long id,
        String name,
        boolean wolEnabled,
        DeviceStatus status
) {

    public static DeviceResponse from(Device device) {
        return from(device, DeviceStatus.UNKNOWN);
    }

    public static DeviceResponse from(Device device, DeviceStatus status) {
        return new DeviceResponse(
                device.getId(),
                device.getName(),
                device.isWolEnabled(),
                status
        );
    }
}
