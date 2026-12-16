package io.github.shhome.homehub.agent.wol;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;

@RestController
public class WakeOnLanController {
    private final WakeOnLanSender sender;

    public WakeOnLanController(WakeOnLanSender sender) {
        this.sender = sender;
    }

    @PostMapping("/api/agent/wol")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void wake(@Valid @RequestBody WakeRequest request) throws IOException {
        sender.send(request.macAddress());
    }

    public record WakeRequest(
            @NotBlank
            @Pattern(regexp = "(?i)([0-9a-f]{2}:){5}[0-9a-f]{2}")
            String macAddress
    ) {
    }
}