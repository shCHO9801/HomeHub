package io.github.shhome.homehub.agent.wol;

import java.util.Arrays;
import java.util.HexFormat;

public final class WakeOnLanPacket {
    private WakeOnLanPacket() {
    }

    public static byte[] fromMacAddress(String macAddress) {
        byte[] mac = HexFormat.ofDelimiter(":").parseHex(macAddress);
        if (mac.length != 6) {
            throw new IllegalArgumentException("MAC 주소는 6바이트여야 합니다.");
        }

        byte[] packet = new byte[6 + 16 * mac.length];
        Arrays.fill(packet, 0, 6, (byte) 0xFF);

        for (int offset = 6; offset < packet.length; offset += mac.length) {
            System.arraycopy(mac, 0, packet, offset, mac.length);
        }

        return packet;
    }
}