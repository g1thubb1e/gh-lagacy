package com.ssafy.githubble.domain.ai.component;

import dev.langchain4j.service.SystemMessage;
import dev.langchain4j.service.TokenStream;
import dev.langchain4j.service.UserMessage;
import dev.langchain4j.service.V;

public interface StreamingGraphRagAssistant {

    @SystemMessage(fromResource = "prompts/graphrag-system.txt")
    TokenStream askStream(@V("context") String context, @UserMessage String question);
}
