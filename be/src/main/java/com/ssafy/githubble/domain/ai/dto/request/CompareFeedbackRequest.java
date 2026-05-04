package com.ssafy.githubble.domain.ai.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CompareFeedbackRequest {

    @NotBlank
    private String question;

    @NotBlank
    private String archId;

    @NotBlank
    @Pattern(regexp = "^[AB]$", message = "selectedAnswer must be 'A' or 'B'")
    private String selectedAnswer;

    @NotBlank
    private String answerA;

    @NotBlank
    private String answerB;

    @NotBlank
    private String questioner;

    private Double responseTime;
}
