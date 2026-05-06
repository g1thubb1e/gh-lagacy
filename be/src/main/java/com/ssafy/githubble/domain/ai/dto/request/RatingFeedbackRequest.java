package com.ssafy.githubble.domain.ai.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RatingFeedbackRequest {

    @NotBlank
    private String question;

    @NotBlank
    private String archId;

    @NotNull
    @Min(1)
    @Max(10)
    private Integer score;

    @NotBlank
    private String answer;

    private String comment;

    @NotBlank
    private String type;

    @NotBlank
    private String questioner;

    private Double responseTime;
}
