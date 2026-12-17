package io.github.shhome.homehub.dashboard.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Getter
@Table(name = "dashboard_boards")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class DashboardBoard {

    @Id
    @Column(name = "user_id")
    private Long userId;

    @Column(name = "tiles_json", nullable = false, columnDefinition = "LONGTEXT")
    private String tilesJson;
}