package io.github.shhome.homehub.monitoring.client;

import io.github.shhome.homehub.monitoring.dto.DockerContainerResponse;
import io.github.shhome.homehub.monitoring.dto.PortStatusResponse;
import io.github.shhome.homehub.monitoring.dto.ServerStatusResponse;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

@Component
public class HostAgentClient {

    private final RestClient restClient;

    public HostAgentClient(
            @Qualifier("hostAgentRestClient")
            RestClient restClient
    ) {
        this.restClient = restClient;
    }

    public ServerStatusResponse getStatus() {
        ServerStatusResponse response = restClient
                .get()
                .uri("/api/agent/status")
                .retrieve()
                .body(ServerStatusResponse.class);

        return Objects.requireNonNull(
                response,
                "Host Agent 응답 본문이 없습니다."
        );
    }

    public List<DockerContainerResponse> getContainers() {
        List<DockerContainerResponse> response = restClient
                .get()
                .uri("/api/agent/docker/containers")
                .retrieve()
                .body(
                        new ParameterizedTypeReference<
                                List<DockerContainerResponse>
                        >() {
                        }
                );

        return Objects.requireNonNull(
                response,
                "Host Agent 컨테이너 응답 본문이 없습니다."
        );
    }

    public List<PortStatusResponse> getPorts() {
        List<PortStatusResponse> response = restClient
                .get()
                .uri("/api/agent/ports")
                .retrieve()
                .body(
                        new ParameterizedTypeReference<
                                List<PortStatusResponse>
                                >() {
                        }
                );

        return Objects.requireNonNull(
                response,
                "Host Agent 포트 응답 본문이 없습니다."
        );
    }

    public void wake(String macAddress) {
        restClient
                .post()
                .uri("/api/agent/wol")
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("macAddress", macAddress))
                .retrieve()
                .toBodilessEntity();
    }

    public Set<String> getRespondingMacAddresses() {
        var response = restClient
                .get()
                .uri("/api/agent/devices/status")
                .retrieve()
                .body(new ParameterizedTypeReference<Set<String>>() {});

        if (response == null) {
            throw new RestClientException("에이전트 장비 상태 응답 본문이 없습니다.");
        }
        return response;
    }
}
