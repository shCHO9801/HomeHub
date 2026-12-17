package io.github.shhome.homehub.dashboard.repository;

import io.github.shhome.homehub.dashboard.entity.DashboardBoard;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface DashboardBoardRepository extends JpaRepository<DashboardBoard, Long> {

    @Modifying
    @Query(value = """
            INSERT INTO dashboard_boards (user_id, tiles_json)
            VALUES (:userId, :tilesJson)
            ON DUPLICATE KEY UPDATE tiles_json = VALUES(tiles_json)
            """, nativeQuery = true)
    void upsert(
            @Param("userId") Long userId,
            @Param("tilesJson") String tilesJson
    );
}