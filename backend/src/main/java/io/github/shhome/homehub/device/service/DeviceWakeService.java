package io.github.shhome.homehub.device.service;

import io.github.shhome.homehub.monitoring.client.HostAgentClient;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class DeviceWakeService {
    private final DeviceService deviceService;
    private final HostAgentClient hostAgentClient;

    public void wake(String username, Long deviceId) {
        String macAddress = deviceService.getAccessibleMacAddress(username, deviceId);
        hostAgentClient.wake(macAddress);
    }
}
