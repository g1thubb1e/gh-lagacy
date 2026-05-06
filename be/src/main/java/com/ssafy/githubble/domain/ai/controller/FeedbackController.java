package com.ssafy.githubble.domain.ai.controller;

import com.ssafy.githubble.domain.ai.dto.request.CompareFeedbackRequest;
import com.ssafy.githubble.domain.ai.dto.request.RatingFeedbackRequest;
import com.ssafy.githubble.domain.ai.service.FeedbackService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/v1/feedback")
@RequiredArgsConstructor
public class FeedbackController {

    private final FeedbackService feedbackService;

    @PostMapping("/compare")
    public ResponseEntity<Void> compareAnswers(@Valid @RequestBody CompareFeedbackRequest request) {
        feedbackService.saveCompareFeedback(
                request.getQuestion(),
                request.getArchId(),
                request.getSelectedAnswer(),
                request.getAnswerA(),
                request.getAnswerB(),
                request.getQuestioner(),
                request.getResponseTime()
        );
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/rate")
    public ResponseEntity<Void> rateAnswer(@Valid @RequestBody RatingFeedbackRequest request) {
        feedbackService.saveRatingFeedback(
                request.getQuestion(),
                request.getArchId(),
                request.getScore(),
                request.getAnswer(),
                request.getComment(),
                request.getType(),
                request.getQuestioner(),
                request.getResponseTime()
        );
        return ResponseEntity.noContent().build();
    }
}
