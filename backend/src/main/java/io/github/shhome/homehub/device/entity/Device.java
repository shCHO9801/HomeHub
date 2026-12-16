package io.github.shhome.homehub.device.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;

@Getter
@Entity
@Table(name = "devices")
public class Device {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 80)
    private String name;

    @Column(name = "mac_address", nullable = false, columnDefinition = "CHAR(17)")
    private String macAddress;

    @Column(name = "owner_user_id", nullable = false)
    private Long ownerUserId;

    @Column(name = "wol_enabled", nullable = false)
    private boolean wolEnabled;

    protected Device() {
    }

    private Device(String name, String macAddress, Long ownerUserId) {
        this.name = name;
        this.macAddress = macAddress;
        this.ownerUserId = ownerUserId;
    }

    public static Device of(String name, String macAddress, Long ownerUserId) {
        return new Device(name, macAddress, ownerUserId);
    }

    public void setWolEnabled(boolean enabled) {
        this.wolEnabled = enabled;
    }

    public void updateDetails(String name, String macAddress, Long ownerUserId) {
        this.name = name;
        this.macAddress = macAddress;
        this.ownerUserId = ownerUserId;
    }
}