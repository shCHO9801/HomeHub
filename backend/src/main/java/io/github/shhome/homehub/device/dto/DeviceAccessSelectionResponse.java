package io.github.shhome.homehub.device.dto;

import java.util.List;

public record DeviceAccessSelectionResponse(
        List<Long> ownedDeviceIds,
        List<Long> sharedDeviceIds
) {
}
