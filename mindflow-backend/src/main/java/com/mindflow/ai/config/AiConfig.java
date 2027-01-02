package com.mindflow.ai.config;

import java.time.Duration;
import com.mindflow.ai.provider.GeminiProvider;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.beans.factory.annotation.Value;
import tools.jackson.databind.ObjectMapper;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

@Configuration
@EnableConfigurationProperties(AiProperties.class)
public class AiConfig {

    // Pro is never called unless explicitly enabled by the deployment owner.
    @Bean
    @ConditionalOnProperty(name = "app.ai.gemini.pro-enabled", havingValue = "true")
    public GeminiProvider geminiProProvider(RestClient aiRestClient, AiProperties properties,
            ObjectMapper mapper, @Value("${app.ai.gemini.pro-model}") String model) {
        var config = properties.gemini();
        return new GeminiProvider(aiRestClient,
                new AiProperties.ProviderConfig(config.apiKey(), config.baseUrl(), model),
                mapper, "gemini-pro");
    }

    @Bean
    public RestClient aiRestClient(AiProperties properties) {

        SimpleClientHttpRequestFactory factory =
                new SimpleClientHttpRequestFactory();

        factory.setConnectTimeout(Duration.ofSeconds(10));

        factory.setReadTimeout(
                Duration.ofSeconds(properties.timeoutSeconds())
        );

        return RestClient.builder()
                .requestFactory(factory)
                .build();
    }
}