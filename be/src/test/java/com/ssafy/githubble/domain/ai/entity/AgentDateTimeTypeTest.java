package com.ssafy.githubble.domain.ai.entity;

import com.ssafy.githubble.domain.ai.dto.reseponse.ConversationResponse;
import com.ssafy.githubble.domain.ai.dto.reseponse.MessageResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.lang.reflect.Field;
import java.lang.reflect.RecordComponent;
import java.time.LocalDateTime;
import java.util.Arrays;

import static org.assertj.core.api.Assertions.assertThat;

class AgentDateTimeTypeTest {

    @Test
    @DisplayName("AI 엔티티의 날짜/시간 필드는 LocalDateTime을 사용한다")
    void aiEntityDateTimeFieldsUseLocalDateTime() throws NoSuchFieldException {
        assertThat(fieldType(EmbeddingEntity.class, "createdAt")).isEqualTo(LocalDateTime.class);
        assertThat(fieldType(AgentConversation.class, "createdAt")).isEqualTo(LocalDateTime.class);
        assertThat(fieldType(AgentConversation.class, "updatedAt")).isEqualTo(LocalDateTime.class);
        assertThat(fieldType(AgentMessage.class, "createdAt")).isEqualTo(LocalDateTime.class);
    }

    @Test
    @DisplayName("AI 응답 DTO의 날짜/시간 필드는 LocalDateTime을 사용한다")
    void aiResponseDateTimeFieldsUseLocalDateTime() {
        assertThat(recordComponentType(ConversationResponse.class, "createdAt")).isEqualTo(LocalDateTime.class);
        assertThat(recordComponentType(ConversationResponse.class, "updatedAt")).isEqualTo(LocalDateTime.class);
        assertThat(recordComponentType(MessageResponse.class, "createdAt")).isEqualTo(LocalDateTime.class);
    }

    private Class<?> fieldType(Class<?> targetClass, String fieldName) throws NoSuchFieldException {
        Field field = targetClass.getDeclaredField(fieldName);
        return field.getType();
    }

    private Class<?> recordComponentType(Class<?> targetClass, String componentName) {
        return Arrays.stream(targetClass.getRecordComponents())
                .filter(component -> component.getName().equals(componentName))
                .findFirst()
                .map(RecordComponent::getType)
                .orElseThrow();
    }
}
