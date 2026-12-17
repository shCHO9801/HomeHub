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
import java.util.HashSet;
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

        validatePlacement(validatedTiles);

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
                if (tile.deviceId() == null || tile.label() != null || tile.url() != null || tile.widget() != null
                        || tile.metric() != null || tile.inLibrary() != null) {
                    throw new BusinessException(INVALID_REQUEST);
                }

                if (!accessibleDeviceIds.contains(tile.deviceId())) {
                    throw new BusinessException(DEVICE_NOT_FOUND);
                }

                yield tile;
            }
            case WIDGET -> {
                if (tile.widget() == null || tile.label() != null || tile.url() != null
                        || tile.deviceId() != null || tile.cell() == null || tile.inLibrary() != null
                        || (tile.metric() != null && (tile.widget() != DashboardTile.Widget.SERVER
                        && tile.widget() != DashboardTile.Widget.NAS || !Integer.valueOf(1).equals(tile.width())))) {
                    throw new BusinessException(INVALID_REQUEST);
                }
                yield tile;
            }
        };
    }

    private void validatePlacement(List<DashboardTile> tiles) {
        boolean positioned = tiles.stream().anyMatch(tile -> tile.cell() != null || tile.width() != null);
        if (!positioned) return;

        Set<Integer> occupied = new HashSet<>();
        Set<WidgetSelection> widgets = new HashSet<>();
        for (DashboardTile tile : tiles) {
            if (Boolean.TRUE.equals(tile.inLibrary())) continue;

            Integer cell = tile.cell();
            Integer width = tile.width();
            boolean compact = tile.type() != DashboardTile.Type.WIDGET
                    || tile.widget() == DashboardTile.Widget.PORTS || tile.metric() != null;
            boolean launcher = tile.widget() == DashboardTile.Widget.SERVICES
                    || tile.widget() == DashboardTile.Widget.INCIDENTS;
            boolean supportedWidth = width != null && (width == 2 || width == (compact ? 1 : 4) || (launcher && width == 1));
            if (cell == null || cell < 0 || cell >= 400 || !supportedWidth
                    || cell % 4 + width > 4) {
                throw new BusinessException(INVALID_REQUEST);
            }

            if (tile.widget() != null && !widgets.add(new WidgetSelection(tile.widget(), tile.metric()))) {
                throw new BusinessException(INVALID_REQUEST);
            }

            for (int slot = cell; slot < cell + width; slot++) {
                if (!occupied.add(slot)) throw new BusinessException(INVALID_REQUEST);
            }
        }
    }

    private DashboardTile validateLink(DashboardTile tile) {
        if (tile.label() == null || tile.label().isBlank()
                || tile.url() == null || tile.url().isBlank()
                || tile.deviceId() != null || tile.widget() != null || tile.metric() != null
                || (tile.inLibrary() != null && (!tile.inLibrary() || tile.cell() != null || tile.width() != null))) {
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
                null, null, tile.cell(), tile.width(), null, tile.inLibrary()
        );
    }
    private record WidgetSelection(DashboardTile.Widget widget, DashboardTile.Metric metric) {
    }
}
