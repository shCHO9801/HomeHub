package io.github.shhome.homehub.device.repository;

import io.github.shhome.homehub.device.entity.Device;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface DeviceRepository extends JpaRepository<Device, Long> {

    @Query(value = """
            SELECT d.*
            FROM devices d
            WHERE d.owner_user_id = :userId
               OR EXISTS (
                   SELECT 1
                   FROM device_access da
                   WHERE da.device_id = d.id
                     AND da.user_id = :userId
               )
            ORDER BY d.id
            """, nativeQuery = true)
    List<Device> findAccessibleDevices(@Param("userId") Long userId);

    @Modifying
    @Query(value = """
        INSERT INTO device_access (device_id, user_id)
        VALUES (:deviceId, :userId)
        ON DUPLICATE KEY UPDATE user_id = VALUES(user_id)
        """, nativeQuery = true)
    void grantAccess(@Param("deviceId") Long deviceId, @Param("userId") Long userId);

    @Query(value = """
        SELECT d.*
        FROM devices d
        WHERE d.id = :deviceId
          AND (
              d.owner_user_id = :userId
              OR EXISTS (
                  SELECT 1
                  FROM device_access da
                  WHERE da.device_id = d.id
                    AND da.user_id = :userId
              )
          )
        """, nativeQuery = true)
    Optional<Device> findAccessibleDevice(
            @Param("deviceId") Long deviceId,
            @Param("userId") Long userId
    );

    @Query(value = """
        SELECT da.device_id
        FROM device_access da
        JOIN devices d ON d.id = da.device_id
        WHERE da.user_id = :userId
          AND d.owner_user_id <> :userId
        ORDER BY da.device_id
        """, nativeQuery = true)
    List<Long> findSharedDeviceIds(@Param("userId") Long userId);

    @Query(value = """
        SELECT id FROM devices
        WHERE owner_user_id = :userId
        ORDER BY id
        """, nativeQuery = true)
    List<Long> findOwnedDeviceIds(@Param("userId") Long userId);

    @Modifying
    @Query(value = """
        DELETE FROM device_access
        WHERE user_id = :userId AND device_id = :deviceId
        """, nativeQuery = true)
    void revokeAccess(
            @Param("deviceId") Long deviceId,
            @Param("userId") Long userId
    );
}