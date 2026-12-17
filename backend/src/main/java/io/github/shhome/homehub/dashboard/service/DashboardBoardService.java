package io.github.shhome.homehub.dashboard.service;

import io.github.shhome.homehub.common.exception.BusinessException;
import io.github.shhome.homehub.dashboard.dto.DashboardBoardResponse;
import io.github.shhome.homehub.dashboard.dto.DashboardTile;
import io.github.shhome.homehub.dashboard.repository.DashboardBoardRepository;
import io.github.shhome.homehub.device.entity.Device;
import io.github.shhome.homehub.device.repository.DeviceRepository;
import io.github.shhome.homehub.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

import java.net.URI;
import java.util.Arrays;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

import static io.github.shhome.homehub.common.exception.ErrorCode.DEVICE_NOT_FOUND;
import static io.github.shhome.homehub.common.exception.ErrorCode.INVALID_REQUEST;
import static io.github.shhome.homehub.common.exception.ErrorCode.USER_NOT_FOUND;

@Service
@RequiredArgsConstructor
public class DashboardBoardService {

    private final DashboardBoardRepository boardRepository;
    private final UserRepository userRepository;
    private final DeviceRepository deviceRepository;
    private final ObjectMapper objectMapper;

    @Transactional(readOnly = true)
    public DashboardBoardResponse getBoard(String username) {
        Long userId = getUserId(username);
        var board = boardRepository.findById(userId);

        if (board.isEmpty()) {
            return new DashboardBoardResponse(null);
        }

        DashboardTile[] tiles = objectMapper.readValue(
                board.get().getTilesJson(),
                DashboardTile[].class
        );
        Set<Long> accessibleDeviceIds = getAccessibleDeviceIds(userId);

        return new DashboardBoardResponse(
                Arrays.stream(tiles)
                        .filter(tile -> tile.type() != DashboardTile.Type.DEVICE
                                || accessibleDeviceIds.contains(tile.deviceId()))
                        .toList()
        );
    }

    @Transactional
    public void saveBoard(String username, List<DashboardTile> tiles) {
        Long userId = getUserId(username);
        Set<Long> accessibleDeviceIds = getAccessibleDeviceIds(userId);

        List<DashboardTile> validatedTiles = tiles.stream()
                .map(tile -> validateTile(tile, accessibleDeviceIds))
                .toList();

        boardRepository.upsert(
                userId,
                objectMapper.writeValueAsString(validatedTiles)
        );
    }

    private Long getUserId(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new BusinessException(USER_NOT_FOUND))
                .getId();
    }

    private Set<Long> getAccessibleDeviceIds(Long userId) {
        return deviceRepository.findAccessibleDevices(userId).stream()
                .map(Device::getId)
                .collect(Collectors.toSet());
    }

    private DashboardTile validateTile(
            DashboardTile tile,
            Set<Long> accessibleDeviceIds
    ) {
        return switch (tile.type()) {
            case LINK -> validateLink(tile);
            case DEVICE -> {
                if (tile.deviceId() == null || tile.label() != null || tile.url() != null) {
                    throw new BusinessException(INVALID_REQUEST);
                }

                if (!accessibleDeviceIds.contains(tile.deviceId())) {
                    throw new BusinessException(DEVICE_NOT_FOUND);
                }

                yield tile;
            }
        };
    }

    private DashboardTile validateLink(DashboardTile tile) {
        if (tile.label() == null || tile.label().isBlank()
                || tile.url() == null || tile.url().isBlank()
                || tile.deviceId() != null) {
            throw new BusinessException(INVALID_REQUEST);
        }

        String url = tile.url().strip();
        URI uri;

        try {
            uri = URI.create(url);
        } catch (IllegalArgumentException exception) {
            throw new BusinessException(INVALID_REQUEST);
        }

        if ((! "https".equalsIgnoreCase(uri.getScheme())
                && ! "http".equalsIgnoreCase(uri.getScheme()))
                || uri.getHost() == null || uri.getUserInfo() != null) {
            throw new BusinessException(INVALID_REQUEST);
        }

        return new DashboardTile(
                DashboardTile.Type.LINK,
                tile.label().strip(),
                url,
                null
        );
    }
}