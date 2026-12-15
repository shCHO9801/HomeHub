package io.github.shhome.homehub.device.service;

import io.github.shhome.homehub.common.exception.BusinessException;
import io.github.shhome.homehub.common.exception.ErrorCode;
import io.github.shhome.homehub.device.dto.DeviceAccessRequest;
import io.github.shhome.homehub.device.dto.DeviceRegistrationRequest;
import io.github.shhome.homehub.device.dto.DeviceResponse;
import io.github.shhome.homehub.device.entity.Device;
import io.github.shhome.homehub.device.repository.DeviceRepository;
import io.github.shhome.homehub.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;

import static io.github.shhome.homehub.common.exception.ErrorCode.DEVICE_NOT_FOUND;
import static io.github.shhome.homehub.common.exception.ErrorCode.USER_NOT_FOUND;

@Service
@RequiredArgsConstructor
public class DeviceService {
    private final UserRepository userRepository;
    private final DeviceRepository deviceRepository;

    @Transactional(readOnly = true)
    public List<DeviceResponse> getAccessibleDevices(String username) {
        var user = userRepository.findByUsername(username)
                .orElseThrow(() -> new BusinessException(USER_NOT_FOUND));

        return deviceRepository.findAccessibleDevices(user.getId())
                .stream()
                .map(DeviceResponse::from)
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

        return DeviceResponse.from(deviceRepository.save(device));
    }

    @Transactional
    public void grantAccess(Long deviceId, DeviceAccessRequest request) {
        if(!deviceRepository.existsById(deviceId)) {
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
}
