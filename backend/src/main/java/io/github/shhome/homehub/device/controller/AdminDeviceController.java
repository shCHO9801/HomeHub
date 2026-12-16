package io.github.shhome.homehub.device.controller;

import io.github.shhome.homehub.device.dto.DeviceResponse;
import io.github.shhome.homehub.device.dto.WolSettingsRequest;
import io.github.shhome.homehub.device.service.DeviceService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/devices")
@RequiredArgsConstructor
public class AdminDeviceController {
    private final DeviceService deviceService;

    @GetMapping
    public List<DeviceResponse> getDevices() {
        return deviceService.getAllDevices();
    }

    @PatchMapping("/{deviceId}/wol")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void updateWolEnabled(
            @PathVariable("deviceId") Long deviceId,
            @Valid @RequestBody WolSettingsRequest request
    ) {
        deviceService.updateWolEnabled(deviceId, request.enabled());
    }

}
