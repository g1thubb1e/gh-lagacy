package com.ssafy.githubble.global.exception;

import com.ssafy.githubble.global.code.ErrorCode;
import com.ssafy.githubble.global.dto.ApiResult;
import jakarta.validation.ConstraintViolationException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.support.DefaultMessageSourceResolvable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    // 비즈니스 예외 처리
    @ExceptionHandler(BusinessException.class)
    public ResponseEntity<ApiResult<String>> handleBusinessException(BusinessException e) {
        return ApiResult.error(e.getErrorCode(), e.getMessage());
    }

    // 알 수 없는 예외 처리
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiResult<Void>> handleException(Exception e) {
        log.error("알 수 없는 예외가 발생했습니다.", e);
        return ApiResult.error(ErrorCode.INTERNAL_SERVER_ERROR);
    }
}
