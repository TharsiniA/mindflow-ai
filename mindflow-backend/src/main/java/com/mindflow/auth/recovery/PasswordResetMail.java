package com.mindflow.auth.recovery;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.net.URI;
import java.time.Duration;
import java.util.List;
import java.util.Map;

@Component
public class PasswordResetMail {
    private final String apiKey;
    private final String sender;
    private final String frontendUrl;
    private final RestClient client;

    public PasswordResetMail(@Value("${app.password-reset.api-key:}") String apiKey,
            @Value("${app.password-reset.sender:}") String sender,
            @Value("${app.password-reset.frontend-url:http://localhost:5173}") String frontendUrl) {
        this.apiKey = apiKey;
        this.sender = sender;
        this.frontendUrl = frontendUrl.replaceAll("/+$", "");
        var factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(5));
        factory.setReadTimeout(Duration.ofSeconds(10));
        client = RestClient.builder().requestFactory(factory).build();
    }

    public boolean enabled() {
        if (apiKey.isBlank() || sender.isBlank()) return false;
        try {
            URI uri = URI.create(frontendUrl);
            return uri.getHost() != null && uri.getUserInfo() == null && uri.getQuery() == null
                    && uri.getFragment() == null && (uri.getPath() == null || uri.getPath().isEmpty())
                    && ("https".equals(uri.getScheme()) ||
                        ("http".equals(uri.getScheme()) && "localhost".equals(uri.getHost())));
        } catch (IllegalArgumentException ex) {
            return false;
        }
    }

    void send(PasswordRecoveryService.Delivery delivery) {
        // URL fragment keeps the token out of HTTP request paths and referrer headers.
        String link = frontendUrl + "/reset-password#token=" + delivery.token();
        client.post().uri("https://api.resend.com/emails")
                .headers(h -> h.setBearerAuth(apiKey))
                .body(Map.of("from", sender, "to", List.of(delivery.email()),
                        "subject", "Reset your MindFlow AI password",
                        "text", "To reset your MindFlow AI password, open this link within 20 minutes:\n" + link
                                + "\n\nIf you did not request this, ignore the email."))
                .retrieve().toBodilessEntity();
    }
}
