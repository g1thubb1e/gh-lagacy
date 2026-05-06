package com.ssafy.githubble.domain.ai.config;

import com.ssafy.githubble.domain.ai.component.GraphRagAssistant;
import com.ssafy.githubble.domain.ai.component.RagJudgeAssistant;
import com.ssafy.githubble.domain.ai.component.RoutingAssistant;
import com.ssafy.githubble.domain.ai.component.StreamingGraphRagAssistant;
import dev.langchain4j.model.chat.ChatModel;
import dev.langchain4j.model.chat.StreamingChatModel;
import dev.langchain4j.service.AiServices;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
@RequiredArgsConstructor
public class AssistantConfig {

    private final ChatModel chatLanguageModel;
    private final StreamingChatModel streamingChatModel;

    @Bean
    public GraphRagAssistant graphRagAssistant() {
        return AiServices.builder(GraphRagAssistant.class)
                .chatModel(chatLanguageModel)
                .build();
    }

    @Bean
    public StreamingGraphRagAssistant streamingGraphRagAssistant() {
        return AiServices.builder(StreamingGraphRagAssistant.class)
                .streamingChatModel(streamingChatModel)
                .build();
    }

    @Bean
    public RagJudgeAssistant ragJudgeAssistant(@Qualifier("judgeChatModel") ChatModel judgeChatModel) {
        return AiServices.builder(RagJudgeAssistant.class)
                .chatModel(judgeChatModel)
                .build();
    }

    @Bean
    public RoutingAssistant routingAssistant(@Qualifier("routingChatModel") ChatModel routingChatModel) {
        return AiServices.builder(RoutingAssistant.class)
                .chatModel(routingChatModel)
                .build();
    }
}
