package io.github.shhome.homehub.device.dto;

import io.github.shhome.homehub.device.entity.Device;

public record DeviceResponse(Long id, String name) {

    public static DeviceResponse from(Device device) {
        return new DeviceResponse(device.getId(), device.getName());
    }
}
