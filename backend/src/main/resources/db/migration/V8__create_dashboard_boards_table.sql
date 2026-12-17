CREATE TABLE dashboard_boards
(
    user_id    BIGINT   NOT NULL,
    tiles_json LONGTEXT NOT NULL,

    CONSTRAINT pk_dashboard_boards PRIMARY KEY (user_id),
    CONSTRAINT fk_dashboard_boards_user
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT chk_dashboard_boards_tiles_json
        CHECK (JSON_VALID(tiles_json))
);