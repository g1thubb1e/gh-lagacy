# GitDiagram Backend 실행 가이드

이 문서는 Docker 컨테이너를 쓰지 않고 로컬에서 백엔드 서버를 실행하기 위한 세팅 가이드입니다.

## 1. 요구 사항

- Python `3.14`
- `uv`
- Bun `1.3.x`
- GitHub Personal Access Token
- OpenAI 호환 API key

Mermaid 문법 검증은 Node/Bun 스크립트로 실행되므로 Python 의존성뿐 아니라 Bun 의존성도 필요합니다.

### uv 설치

Windows PowerShell:

```powershell
powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"
```

설치 확인:

```powershell
uv --version
```

macOS/Linux:

```bash
curl -LsSf https://astral.sh/uv/install.sh | sh
```

### Bun 설치

Windows PowerShell:

```powershell
powershell -c "irm bun.sh/install.ps1 | iex"
```

설치 확인:

```powershell
bun --version
```

macOS/Linux:

```bash
curl -fsSL https://bun.sh/install | bash
```

설치 후 새 터미널을 열어야 `uv` 또는 `bun` 명령이 PATH에 잡히는 경우가 있습니다.

## 2. 의존성 설치

프로젝트 루트로 이동합니다.

```powershell
cd C:\Users\SSAFY\Desktop\A305\diagram
```

Python 의존성을 설치합니다.

```powershell
uv sync
```

Bun 의존성을 설치합니다.

```powershell
bun install
```

이미 `.venv`와 `node_modules`가 있다면 생략할 수 있습니다.

## 3. 환경변수 설정

프로젝트 루트의 `.env` 파일을 사용합니다. 실제 secret 값은 커밋하지 마세요.

필수 또는 주요 환경변수:

```env
OPENAI_BASE_URL=
OPENAI_API_KEY=
OPENAI_MODEL=gpt-5.2

HOST=0.0.0.0
PORT=8000
ENVIRONMENT=development
```

### OpenAI 설정

- `OPENAI_API_KEY`: 기본 AI API key입니다.
- `OPENAI_BASE_URL`: OpenAI 호환 프록시나 별도 endpoint를 쓸 때 설정합니다.
- `OPENAI_MODEL`: 생성에 사용할 모델입니다. 비워두면 코드 기본값을 사용합니다.

### GitHub 설정

`/generate/cost`, `/generate/stream` 요청에는 `commitSha`와 `githubPat`가 필요합니다. 하위 호환을 위해 `commit_sha`, `github_pat`도 허용합니다.

```json
{
  "username": "owner",
  "repo": "repo",
  "commitSha": "9fceb02d0ae598e95dc970b74767f19372d61af8",
  "githubPat": "github_pat_..."
}
```

현재 private repository는 지원하지 않습니다. GitHub metadata에서 private repo로 확인되면 생성 전에 차단됩니다.

### S3 저장 설정

생성 성공 artifact를 AWS S3에 저장하려면 아래 값을 설정합니다.

```env
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_REGION=ap-northeast-2
S3_ARTIFACT_BUCKET=
```

저장 경로:

```text
s3://{S3_ARTIFACT_BUCKET}/gh/{username}/{reponame}.json
```

예시:

```text
s3://my-artifact-bucket/gh/yaongmeow/sse-test-for-fe.json
```

저장 JSON:

```json
{
  "version": 1,
  "username": "owner",
  "repo": "repo",
  "commitSha": "9fceb02d0ae598e95dc970b74767f19372d61af8",
  "diagram": "flowchart TD\n...",
  "generatedAt": "2026-05-11T..."
}
```

S3 설정이 없으면 생성은 계속 진행됩니다. 스트림 응답에는 상세 저장 결과를 싣지 않으므로 서버 로그를 확인하세요.

### Ingest 서버 전송 설정

생성 완료 후 외부 ingest 서버로 artifact JSON body를 POST합니다.

```env
BE_SERVER_BASE_URL=http://localhost:8080/api/v1
BE_SERVER_TIMEOUT_SECONDS=60
```

실제 호출 URL:

```text
{BE_SERVER_BASE_URL}/ingest
```

예를 들어 위 설정이면:

```text
http://localhost:8080/api/v1/ingest
```

ingest 서버가 60초 안에 응답하지 않으면 timeout 처리됩니다. 더 오래 걸리는 경우 `BE_SERVER_TIMEOUT_SECONDS`를 늘리세요.

## 4. 서버 실행

가상환경을 직접 활성화해서 실행할 수 있습니다.

```powershell
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

또는 `uv run`으로 실행할 수 있습니다.

```powershell
uv run uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

서버 확인:

```text
http://localhost:8000/healthz
```

Swagger 문서:

```text
http://localhost:8000/docs
```

## 5. 주요 API

예상 비용 조회:

```http
POST /generate/cost
```

생성 스트림:

```http
POST /generate/stream
```

요청 예시:

```json
{
  "username": "yaongmeow",
  "repo": "sse-test-for-fe",
  "commitSha": "9fceb02d0ae598e95dc970b74767f19372d61af8",
  "githubPat": "github_pat_..."
}
```

최종 `complete` SSE 응답에는 다음 주요 필드가 포함됩니다.

설명은 `explanation` SSE 이벤트의 `data.explanation`에 포함됩니다.
`tech_stacks`는 graph 생성이 확정된 직후 `tech_stack` SSE 이벤트의 `data.tech_stacks`에만 포함됩니다.

```json
{
  "status": "complete",
  "session_id": "..."
}
```

## 6. 테스트 실행

일반 테스트:

```powershell
.\.venv\Scripts\python.exe -m pytest -p no:cacheprovider tests\test_generate_ingest.py tests\test_generate_repository.py tests\test_generate_router.py tests\test_pricing.py tests\test_layered_architecture.py
```

전체 테스트:

```powershell
.\.venv\Scripts\python.exe -m pytest -p no:cacheprovider
```

주의: Mermaid validator 실행 환경에서 `bun`을 찾지 못하면 `tests/test_graph_service.py`가 실패할 수 있습니다. 이 경우 Bun 설치와 `bun install` 여부를 먼저 확인하세요.

## 7. 자주 보는 문제

### S3에 업로드되지 않음

서버 로그와 S3 artifact 생성 여부를 확인하세요.

- `status: "skipped"`: S3 환경변수가 서버 시작 시점에 잡히지 않았습니다.
- `status: "failed"`: AWS 권한, 버킷 이름, 리전, 정책 문제입니다.
- `status: "success"`: `bucket`과 `key` 위치에 저장됐습니다.

`.env`를 수정한 뒤에는 서버를 재시작해야 합니다.

### Ingest 요청 timeout

서버 로그의 `ingest_result`를 확인하세요.

```text
Read timed out
```

이면 ingest 서버가 제한 시간 안에 응답하지 않은 것입니다. `BE_SERVER_TIMEOUT_SECONDS`를 늘리거나 ingest 서버가 빠르게 응답하도록 수정하세요.

### Private repo 요청 실패

현재 private repository는 지원하지 않습니다. 응답은 다음 코드로 내려옵니다.

```json
{
  "status": "error",
  "session_id": "..."
}
```
