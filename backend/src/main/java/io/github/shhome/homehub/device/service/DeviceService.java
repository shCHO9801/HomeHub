package io.github.shhome.homehub.device.service;

import io.github.shhome.homehub.common.exception.BusinessException;
import io.github.shhome.homehub.common.exception.ErrorCode;
import io.github.shhome.homehub.device.dto.DeviceResponse;
import io.github.shhome.homehub.device.repository.DeviceRepository;
import io.github.shhome.homehub.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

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
}
