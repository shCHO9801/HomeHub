package io.github.shhome.homehub.device.service;

import io.github.shhome.homehub.common.exception.BusinessException;
import io.github.shhome.homehub.device.dto.DeviceAccessRequest;
import io.github.shhome.homehub.device.dto.DeviceRegistrationRequest;
import io.github.shhome.homehub.device.dto.DeviceResponse;
import io.github.shhome.homehub.device.dto.DeviceStatus;
import io.github.shhome.homehub.device.entity.Device;
import io.github.shhome.homehub.device.repository.DeviceRepository;
import io.github.shhome.homehub.monitoring.client.HostAgentClient;
import io.github.shhome.homehub.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.hibernate.exception.ConstraintViolationException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClientException;

import java.util.List;
import java.util.Locale;
import java.util.Set;

import static io.github.shhome.homehub.common.exception.ErrorCode.*;

@Service
@RequiredArgsConstructor
public class DeviceService {
    private final UserRepository userRepository;
    private final DeviceRepository deviceRepository;
    private final HostAgentClient hostAgentClient;

    @Transactional(readOnly = true)
    public List<DeviceResponse> getAccessibleDevices(String username) {
        var user = userRepository.findByUsername(username)
                .orElseThrow(() -> new BusinessException(USER_NOT_FOUND));

        var devices = deviceRepository.findAccessibleDevices(user.getId());
        if (devices.isEmpty()) {
            return List.of();
        }

        Set<String> respondingMacs;
        try {
            respondingMacs = hostAgentClient.getRespondingMacAddresses();
        } catch (RestClientException exception) {
            return devices.stream().map(DeviceResponse::from).toList();
        }

        return devices.stream()
                .map(device -> DeviceResponse.from(
                        device,
                        respondingMacs.contains(device.getMacAddress().toUpperCase(Locale.ROOT))
                                ? DeviceStatus.ONLINE
                                : DeviceStatus.OFFLINE
                ))
                .toList();
    }

    @Transactional
    public DeviceResponse registerDevice(DeviceRegistrationRequest request) {
        var owner = userRepository.findByUsername(request.ownerUsername().trim())
                .orElseThrow(() -> new BusinessException(USER_NOT_FOUND));

        var device = Device.of(
                request.name().trim(),
                request.macAddress().toUpperCase(Locale.ROOT),
                owner.getId()
        );

        try {
            return DeviceResponse.from(deviceRepository.saveAndFlush(device));
        } catch (DataIntegrityViolationException exception) {
            if (exception.getCause() instanceof ConstraintViolationException violation
                    && "uk_devices_mac_address".equalsIgnoreCase(violation.getConstraintName())) {
                throw new BusinessException(DEVICE_MAC_ALREADY_EXISTS);
            }
            throw exception;
        }
    }

    @Transactional
    public void grantAccess(Long deviceId, DeviceAccessRequest request) {
        if (!deviceRepository.existsById(deviceId)) {
            throw new BusinessException(DEVICE_NOT_FOUND);
        }

        var user = userRepository.findByUsername(request.username().trim())
                .orElseThrow(() -> new BusinessException(USER_NOT_FOUND));

        deviceRepository.grantAccess(deviceId, user.getId());
    }

    @Transactional(readOnly = true)
    public List<DeviceResponse> getAllDevices() {
        return deviceRepository.findAll(Sort.by("id"))
                .stream()
                .map(DeviceResponse::from)
                .toList();
    }

    @Transactional
    public void updateWolEnabled(Long deviceId, boolean enabled) {
        var device = deviceRepository.findById(deviceId)
                .orElseThrow(() -> new BusinessException(DEVICE_NOT_FOUND));

        device.setWolEnabled(enabled);
    }

    @Transactional(readOnly = true)
    public String getAccessibleMacAddress(String username, Long deviceId) {
        var user = userRepository.findByUsername(username)
                .orElseThrow(() -> new BusinessException(USER_NOT_FOUND));

        var device = deviceRepository.findAccessibleDevice(deviceId, user.getId())
                .orElseThrow(() -> new BusinessException(DEVICE_NOT_FOUND));

        if (!device.isWolEnabled()) {
            throw new BusinessException(DEVICE_WOL_DISABLED);
        }

        return device.getMacAddress();
    }
}
