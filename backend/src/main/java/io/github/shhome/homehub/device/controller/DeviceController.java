package io.github.shhome.homehub.device.controller;

import io.github.shhome.homehub.device.dto.DeviceResponse;
import io.github.shhome.homehub.device.service.DeviceService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/devices")
@RequiredArgsConstructor
public class DeviceController {
    private final DeviceService deviceService;

    @GetMapping
    public List<DeviceResponse> getDevices(Authentication authentication) {
        return deviceService.getAccessibleDevices(authentication.getName());
    }
}
