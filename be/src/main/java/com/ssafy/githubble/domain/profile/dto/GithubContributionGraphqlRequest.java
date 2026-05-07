package com.ssafy.githubble.domain.profile.dto;

public record GithubContributionGraphqlRequest(
        String query,
        Variables variables
) {
    public record Variables(
            String login,
            String from,
            String to
    ) {
    }

    public static GithubContributionGraphqlRequest of(
            String query,
            String login,
            String from,
            String to
    ) {
        return new GithubContributionGraphqlRequest(
                query,
                new Variables(login, from, to)
        );
    }
}
