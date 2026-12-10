package io.github.shhome.homehub.monitoring.servicehealth.service;

import io.github.shhome.homehub.monitoring.config.ServiceHealthProperties;
import lombok.AllArgsConstructor;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

@Component
public class ServiceHealthChecker {

    private final HttpClient httpClient;

    public ServiceHealthChecker(
            @Qualifier("serviceHealthHttpClient")  HttpClient httpClient
    ) {
        this.httpClient = httpClient;
    }

    public CheckResult check(ServiceHealthProperties.Target target) {
        HttpRequest request = HttpRequest.newBuilder(target.healthUrl())
                .timeout(Duration.ofSeconds(3))
                .GET()
                .build();

        long startedAt = System.nanoTime();

        try {
            var response = httpClient.send(
                    request,
                    HttpResponse.BodyHandlers.discarding()
            );

            long elapsedMillis =
                    Duration.ofNanos(System.nanoTime() - startedAt).toMillis();

            return new CheckResult(response.statusCode(), elapsedMillis);
        } catch (IOException exception) {
            return new CheckResult(null, null);
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            return new CheckResult(null, null);
        }
    }

    public record CheckResult(Integer statusCode, Long responseTimeMillis) {}
}
