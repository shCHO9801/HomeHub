package io.github.shhome.homehub.agent.device.service;

import io.github.shhome.homehub.agent.device.config.DeviceStatusProperties;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.nio.file.Files;
import java.util.Locale;
import java.util.Set;
import java.util.concurrent.TimeUnit;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class DeviceStatusService {

    private static final Pattern RESPONSE_LINE = Pattern.compile(
            "^\\d{1,3}(?:\\.\\d{1,3}){3}\\s+((?:[0-9a-fA-F]{2}:){5}[0-9a-fA-F]{2})(?:\\s.*)?$"
    );

    private final DeviceStatusProperties properties;

    public Set<String> getRespondingMacAddresses() throws IOException {
        var outputFile = Files.createTempFile("homehub-device-status-", ".txt");
        try {
            var process = new ProcessBuilder(properties.statusCommand())
                    .redirectOutput(outputFile.toFile())
                    .redirectError(ProcessBuilder.Redirect.DISCARD)
                    .start();

            try {
                if (!process.waitFor(properties.commandTimeout().toMillis(), TimeUnit.MILLISECONDS)) {
                    throw new IOException("장비 상태 조회 시간이 초과되었습니다.");
                }
                if (process.exitValue() != 0) {
                    throw new IOException("장비 상태 조회 명령이 실패했습니다. 종료 코드=" + process.exitValue());
                }

                return parseRespondingMacAddresses(Files.readString(outputFile));
            } catch (InterruptedException exception) {
                Thread.currentThread().interrupt();
                throw new IOException("장비 상태 조회가 중단되었습니다.", exception);
            } finally {
                if (process.isAlive()) {
                    process.destroyForcibly();
                }
            }
        } finally {
            Files.deleteIfExists(outputFile);
        }
    }

    Set<String> parseRespondingMacAddresses(String output) {
        return output.lines()
                .map(line -> RESPONSE_LINE.matcher(line.strip()))
                .filter(Matcher::matches)
                .map(matcher -> matcher.group(1).toUpperCase(Locale.ROOT))
                .collect(Collectors.toUnmodifiableSet());
    }
}