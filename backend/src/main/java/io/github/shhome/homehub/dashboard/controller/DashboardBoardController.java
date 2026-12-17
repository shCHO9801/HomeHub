package io.github.shhome.homehub.dashboard.controller;

import io.github.shhome.homehub.dashboard.dto.DashboardBoardResponse;
import io.github.shhome.homehub.dashboard.dto.SaveDashboardBoardRequest;
import io.github.shhome.homehub.dashboard.service.DashboardBoardService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/dashboard/board")
@RequiredArgsConstructor
public class DashboardBoardController {

    private final DashboardBoardService boardService;

    @GetMapping
    public DashboardBoardResponse getBoard(Authentication authentication) {
        return boardService.getBoard(authentication.getName());
    }

    @PutMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void saveBoard(
            Authentication authentication,
            @Valid @RequestBody SaveDashboardBoardRequest request
    ) {
        boardService.saveBoard(authentication.getName(), request.tiles());
    }
}