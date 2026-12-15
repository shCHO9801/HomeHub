package io.github.shhome.homehub.user.controller;

import io.github.shhome.homehub.common.exception.BusinessException;
import io.github.shhome.homehub.user.dto.MemberCreationRequest;
import io.github.shhome.homehub.user.service.UserAccountService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

import static io.github.shhome.homehub.common.exception.ErrorCode.INVALID_REQUEST;
import static io.github.shhome.homehub.user.entity.UserRole.MEMBER;
import static java.nio.charset.StandardCharsets.UTF_8;

@RestController
@RequestMapping("/api/admin/users")
@RequiredArgsConstructor
public class AdminUserController {
    private final UserAccountService userAccountService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public void createMember(
            @Valid @RequestBody MemberCreationRequest request
    ) {
        if (request.password().getBytes(UTF_8).length > 72) {
            throw new BusinessException(INVALID_REQUEST);
        }

        userAccountService.create(
                request.username().strip(),
                request.password(),
                MEMBER
        );
    }

    @GetMapping
    public List<String> getEnabledUsernames() {
        return userAccountService.getEnabledUsernames();
    }
}
