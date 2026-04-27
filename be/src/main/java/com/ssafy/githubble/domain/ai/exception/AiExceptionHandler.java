package com.ssafy.githubble.domain.ai.exception;

import com.ssafy.githubble.global.code.ErrorCode;
import com.ssafy.githubble.global.dto.ApiResult;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.concurrent.TimeoutException;

@Slf4j
@RestControllerAdvice
public class AiExceptionHandler {
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<?> handleValidation(MethodArgumentNotValidException ex) {
        List<String> errors = ex.getBindingResult().getFieldErrors().stream()
                .map(fe -> fe.getField() + ": " + fe.getDefaultMessage())
                .toList();
        log.warn("Validation failed: {}", errors);
        return ApiResult.error(errors.toString());
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<?> handleResponseStatus(ResponseStatusException ex) {
        log.warn("ResponseStatusException: {} {}", ex.getStatusCode(), ex.getReason());

        return ApiResult.error(ex.getReason() != null ? ex.getReason() : ex.getMessage());
    }

    @ExceptionHandler(TimeoutException.class)
    public ResponseEntity<?> handleTimeout(TimeoutException ex) {
        log.error("LLM/Embedding timeout: {}", ex.getMessage());

        return ApiResult.error(ErrorCode.AI_TIMEOUT, ex.getMessage());
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<?> handleGeneral(Exception ex) {
        if (isTimeoutCause(ex)) {
            return handleTimeout(new TimeoutException(ex.getMessage()));
        }
        log.error("Unexpected error: {}", ex.getMessage(), ex);
        return ApiResult.error(ErrorCode.INTERNAL_SERVER_ERROR);
    }

    private boolean isTimeoutCause(Throwable ex) {
        Throwable cause = ex;
        for (int i = 0; i < 5 && cause != null; i++) {
            if (cause instanceof TimeoutException
                    || cause.getClass().getSimpleName().contains("Timeout")) {
                return true;
            }
            cause = cause.getCause();
        }
        return false;
    }
}
