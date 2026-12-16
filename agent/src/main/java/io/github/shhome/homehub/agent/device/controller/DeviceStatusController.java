package io.github.shhome.homehub.agent.device.controller;

import io.github.shhome.homehub.agent.device.service.DeviceStatusService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;
import java.util.Set;

@RestController
@RequiredArgsConstructor
public class DeviceStatusController {

    private final DeviceStatusService deviceStatusService;

    @GetMapping("/api/agent/devices/status")
    public Set<String> getRespondingMacAddresses() throws IOException {
        return deviceStatusService.getRespondingMacAddresses();
    }
}
