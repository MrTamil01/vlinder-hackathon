package com.vlinder.trustgrid.agent;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.net.Proxy;
import java.net.URI;
import java.util.Map;

@Component
public class AgentRuntimeClient {
    private final RestClient client;
    private final String sharedSecret;

    public AgentRuntimeClient(RestClient.Builder builder,
                              @Value("${trustgrid.agents.url}") String url,
                              @Value("${trustgrid.agents.shared-secret}") String sharedSecret) {
        URI endpoint = URI.create(url);
        if ("127.0.0.1".equals(endpoint.getHost()) || "localhost".equalsIgnoreCase(endpoint.getHost())
                || "::1".equals(endpoint.getHost())) {
            // Local agent traffic must bypass machine-level HTTP proxies, which can rewrite loopback requests.
            SimpleClientHttpRequestFactory direct = new SimpleClientHttpRequestFactory();
            direct.setProxy(Proxy.NO_PROXY);
            builder.requestFactory(direct);
        }
        this.client = builder.baseUrl(url).build(); this.sharedSecret = sharedSecret;
    }

    public Map<String, Object> analyze(AnalyzeRequest request) {
        Map<String, Object> result = client.post().uri("/internal/workflows/analyze")
                .header("X-TrustGrid-Agent-Key", sharedSecret).body(request)
                .retrieve().body(new ParameterizedTypeReference<>() {});
        if (result == null) throw new IllegalStateException("Agent service returned an empty result.");
        return result;
    }

    public record AnalyzeRequest(String taskId, String title, String request, String document, String scenario) {}
}
