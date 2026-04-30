# ADR: 공통 API 응답 Envelope 사용

- Status: Accepted
- Date: 2026-04-22

## Context

성공/실패마다 응답 구조가 달라지면 프론트엔드 방어 로직이 늘어난다.  
또한 HTTP 상태 코드와 바디 구조가 일관되지 않으면 모니터링과 로그 해석이 어려워진다.

## Decision

- 모든 API의 응답 바디는 `ApiResult<T>` 형태로 통일한다.
- Controller와 ExceptionHandler의 최종 리턴 타입은 `ResponseEntity<ApiResult<T>>`를 기본으로 한다.
- HTTP 상태 코드는 비즈니스 결과와 맞게 사용한다.
- 에러 응답은 프론트 분기와 모니터링을 위해 `errorCode`를 포함한다.

## Standard Shape

```java
public record ApiResult<T>(
    String status,      // "SUCCESS" or "ERROR"
    String message,
    String errorCode,   // success면 null
    T data
) {
    public static <T> ApiResult<T> success(T data) {
        return new ApiResult<>("SUCCESS", "요청이 성공", null, data);
    }

    public static <T> ApiResult<T> error(String errorCode, String message) {
        return new ApiResult<>("ERROR", message, errorCode, null);
    }
}
```

```java
@GetMapping("/{id}")
public ResponseEntity<ApiResult<FestivalResponse>> getFestival(@PathVariable Long id) {
    FestivalResponse data = festivalService.get(id);
    return ResponseEntity.ok(ApiResult.success(data));
}
```

## HTTP Status Principle

| 상황 | 권장 HTTP 상태 |
|---|---|
| 정상 처리 | `200 OK` |
| 잘못된 요청 | `400 BAD_REQUEST` |
| 인증 필요 | `401 UNAUTHORIZED` |
| 권한 없음 | `403 FORBIDDEN` |
| 대상 없음 | `404 NOT_FOUND` |
| 충돌 | `409 CONFLICT` |
| 외부 API 오류 | `502 BAD_GATEWAY` |
| 서버 내부 오류 | `500 INTERNAL_SERVER_ERROR` |

## Consequences

### 장점
- 프론트가 성공/실패 구조를 예측 가능하게 처리할 수 있다.
- Grafana 등에서 4xx/5xx 비율만으로도 상태를 해석하기 쉬워진다.
- 로그 파싱과 검색이 쉬워진다.

### 단점
- 단순 응답도 envelope로 감싸야 해서 코드가 조금 길어진다.
- 제네릭 타입 선언이 길어질 수 있다.

## Notes

비즈니스 예외는 `ErrorCode`의 상태 코드와 메시지를 사용해 `ApiResult.error(...)`로 변환한다.
