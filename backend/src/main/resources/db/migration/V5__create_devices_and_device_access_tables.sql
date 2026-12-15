CREATE TABLE devices
(
    id            BIGINT      NOT NULL AUTO_INCREMENT,
    name          VARCHAR(80) NOT NULL,
    mac_address   CHAR(17)    NOT NULL,
    owner_user_id BIGINT      NOT NULL,

    CONSTRAINT pk_devices PRIMARY KEY (id),
    CONSTRAINT uk_devices_mac_address UNIQUE (mac_address),
    CONSTRAINT fk_devices_owner FOREIGN KEY (owner_user_id) REFERENCES users (id)
);

CREATE TABLE device_access
(
    device_id BIGINT NOT NULL,
    user_id   BIGINT NOT NULL,

    CONSTRAINT pk_device_access PRIMARY KEY (device_id, user_id),
    CONSTRAINT fk_device_access_device FOREIGN KEY (device_id) REFERENCES devices (id),
    CONSTRAINT fk_device_access_user FOREIGN KEY (user_id) REFERENCES users (id)
);