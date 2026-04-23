package com.ssafy.githubble.global.dto;

import com.ssafy.githubble.global.enums.ApiResultStatus;

public record ApiResult<T>(
        ApiResultStatus status,      // "SUCCESS" or "ERROR"
        String message,
        T data
) {
    public static <T> ApiResult<T> success(T data) {
        return new ApiResult<>(ApiResultStatus.SUCCESS, "요청 성공", data);
    }
    public static <T> ApiResult<T> error(String message) {
        return new ApiResult<>(ApiResultStatus.ERROR, message, null);
    }
}
