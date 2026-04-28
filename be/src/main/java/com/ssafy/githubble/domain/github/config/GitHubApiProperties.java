package com.ssafy.githubble.domain.github.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "github.api")
public record GitHubApiProperties(
        String baseUrl,
        String token
) {
    public GitHubApiProperties {
        if (baseUrl == null || baseUrl.isBlank()) {
            baseUrl = "https://api.github.com";
        }
        if (token == null) {
            token = "";
        }
    }
}
