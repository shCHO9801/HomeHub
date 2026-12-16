ALTER TABLE device_access
DROP FOREIGN KEY fk_device_access_device,
    ADD CONSTRAINT fk_device_access_device_cascade
        FOREIGN KEY (device_id) REFERENCES devices (id)
        ON DELETE CASCADE;