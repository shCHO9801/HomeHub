package io.github.shhome.homehub.device.controller;

import io.github.shhome.homehub.device.dto.DeviceAccessRequest;
import io.github.shhome.homehub.device.dto.DeviceRegistrationRequest;
import io.github.shhome.homehub.device.dto.DeviceResponse;
import io.github.shhome.homehub.device.service.DeviceService;
import io.github.shhome.homehub.device.service.DeviceWakeService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/devices")
@RequiredArgsConstructor
public class DeviceController {
    private final DeviceService deviceService;
    private final DeviceWakeService deviceWakeService;

    @GetMapping
    public List<DeviceResponse> getDevices(Authentication authentication) {
        return deviceService.getAccessibleDevices(authentication.getName());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public DeviceResponse registerDevice(
            @Valid @RequestBody DeviceRegistrationRequest request
    ) {
        return deviceService.registerDevice(request);
    }

    @PostMapping("/{deviceId}/access")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void grantAccess(
            @PathVariable("deviceId") Long deviceId,
            @Valid @RequestBody DeviceAccessRequest request
    ) {
        deviceService.grantAccess(deviceId, request);
    }

    @PostMapping("/{deviceId}/wake")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void wake(
            @PathVariable("deviceId") Long deviceId,
            Authentication authentication
    ) {
        deviceWakeService.wake(authentication.getName(), deviceId);
    }
}
