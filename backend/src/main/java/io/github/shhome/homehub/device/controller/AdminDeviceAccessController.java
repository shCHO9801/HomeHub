package io.github.shhome.homehub.device.controller;

import io.github.shhome.homehub.device.dto.DeviceAccessSelectionResponse;
import io.github.shhome.homehub.device.dto.ReplaceDeviceAccessRequest;
import io.github.shhome.homehub.device.service.DeviceService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/users/{username}/device-access")
@RequiredArgsConstructor
public class AdminDeviceAccessController {

    private final DeviceService deviceService;

    @GetMapping
    public DeviceAccessSelectionResponse getDeviceAccess(
            @PathVariable("username") String username
    ) {
        return deviceService.getDeviceAccessSelection(username);
    }

    @PutMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void replaceDeviceAccess(
            @PathVariable("username") String username,
            @Valid @RequestBody ReplaceDeviceAccessRequest request
    ) {
        deviceService.replaceDeviceAccess(username, request.deviceIds());
    }
}
