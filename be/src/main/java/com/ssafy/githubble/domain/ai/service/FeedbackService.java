package com.ssafy.githubble.domain.ai.service;

import com.ssafy.githubble.domain.ai.entity.CompareFeedbackEntity;
import com.ssafy.githubble.domain.ai.entity.RatingFeedbackEntity;
import com.ssafy.githubble.domain.ai.repository.CompareFeedbackRepository;
import com.ssafy.githubble.domain.ai.repository.RatingFeedbackRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class FeedbackService {

    private final CompareFeedbackRepository compareFeedbackRepository;
    private final RatingFeedbackRepository ratingFeedbackRepository;

    @Transactional
    public void saveCompareFeedback(String question, String archId, String selectedAnswer,
                                    String answerA, String answerB, String questioner, Double responseTime) {
        compareFeedbackRepository.save(
                CompareFeedbackEntity.builder()
                        .question(question)
                        .archId(archId)
                        .selectedAnswer(selectedAnswer)
                        .answerA(answerA)
                        .answerB(answerB)
                        .questioner(questioner)
                        .responseTime(responseTime)
                        .build()
        );
    }

    @Transactional
    public void saveRatingFeedback(String question, String archId, Integer score,
                                   String answer, String comment, String type,
                                   String questioner, Double responseTime) {
        ratingFeedbackRepository.save(
                RatingFeedbackEntity.builder()
                        .question(question)
                        .archId(archId)
                        .score(score)
                        .answer(answer)
                        .comment(comment)
                        .type(type)
                        .questioner(questioner)
                        .responseTime(responseTime)
                        .build()
        );
    }
}
