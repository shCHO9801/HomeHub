package io.github.shhome.homehub.device.dto;

import io.github.shhome.homehub.device.entity.Device;

public record AdminDeviceListResponse(
        Long id,
        String name,
        boolean wolEnabled,
        DeviceStatus status,
        String macAddress
) {
    public static AdminDeviceListResponse from(Device device) {
        return new AdminDeviceListResponse(
                device.getId(), device.getName(), device.isWolEnabled(),
                DeviceStatus.UNKNOWN, device.getMacAddress()
        );
    }
}
