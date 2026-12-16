package io.github.shhome.homehub.agent.wol;

import org.springframework.stereotype.Component;

import java.io.IOException;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.InetAddress;

@Component
public class WakeOnLanSender {
    private static final String BROADCAST_ADDRESS = "255.255.255.255";
    private static final int WOL_PORT = 9;

    public void send(String macAddress) throws IOException {
        byte[] payload = WakeOnLanPacket.fromMacAddress(macAddress);
        var packet = new DatagramPacket(
                payload,
                payload.length,
                InetAddress.getByName(BROADCAST_ADDRESS),
                WOL_PORT
        );

        try (var socket = new DatagramSocket()) {
            socket.setBroadcast(true);
            socket.send(packet);
        }
    }
}
