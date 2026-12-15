package io.github.shhome.homehub.user.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record MemberCreationRequest(
        @NotBlank
        @Size(max = 50)
        String username,

        @NotBlank
        @Size(min = 10, max = 72, message = "비밀번호는 10자 이상 72자 이하여야 합니다.")
        String password
) {
    @Override
    public String toString() {
        return "MemberCreationRequest[username=" + username + "]";
    }
}
