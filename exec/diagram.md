# Diagram 빌드 및 배포 정리

## Diagram 서버 실행 순서

Diagram 서버는 `.env` 작성, Python/Bun 의존성 설치가 끝난 뒤 실행합니다. BE 서버는 Diagram 서버가 먼저 켜진 뒤 실행하는 흐름을 기준으로 합니다.

1. `diagram/.env` 파일을 작성합니다.

   `diagram` 프로젝트에서 사용하는 OpenAI 호환 API, S3, BE ingest 연동 값을 설정합니다.

   ```env
   OPENAI_BASE_URL=
   OPENAI_API_KEY=
   OPENAI_MODEL=gpt-5.2

   AWS_ACCESS_KEY_ID=
   AWS_SECRET_ACCESS_KEY=
   AWS_REGION=ap-northeast-2
   S3_ARTIFACT_BUCKET=

   BE_SERVER_BASE_URL=http://localhost:8080/api/v1
   BE_SERVER_TIMEOUT_SECONDS=60

   HOST=0.0.0.0
   PORT=8000
   ENVIRONMENT=development
   ```

2. Python 의존성을 설치합니다.

   ```powershell
   cd C:\Users\SSAFY\Desktop\A305\diagram
   uv sync
   ```

3. Bun 의존성을 설치합니다.

   Mermaid 문법 검증 스크립트가 Bun/Node 패키지를 사용하므로 함께 설치합니다.

   ```powershell
   cd C:\Users\SSAFY\Desktop\A305\diagram
   bun install
   ```

4. FastAPI Diagram 서버를 실행합니다.

   `python-dotenv`를 통해 `diagram/.env` 값을 로드한 뒤 Uvicorn 서버를 실행합니다.

   ```powershell
   cd C:\Users\SSAFY\Desktop\A305\diagram
   uv run uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
   ```

   서버는 기본적으로 `8000` 포트에서 실행됩니다.

   ```text
   http://localhost:8000/healthz
   http://localhost:8000/docs
   ```

## 1. 사용한 JVM, 웹서버, WAS 제품 종류와 설정 값, 버전

### 개발 및 빌드 환경

| 항목 | 내용 |
| --- | --- |
| 프로젝트 경로 | `diagram` |
| 프로젝트명 | `gitdiagram-backend` |
| 언어 | Python, TypeScript/JavaScript |
| Python 버전 | 3.14 |
| Python 패키지/실행 도구 | uv |
| uv 버전 | Dockerfile 기준 0.11.2 |
| Bun 버전 | 1.3.11 |
| Node/Bun 용도 | Mermaid 문법 검증 스크립트 실행 |
| IDE | PyCharm 2026.1 |

### 웹서버/WAS

| 항목 | 내용 |
| --- | --- |
| 웹 프레임워크 | FastAPI 0.136.1 |
| ASGI 서버 | Uvicorn 0.46.0 |
| 런타임 서버 옵션 | `uvicorn app.main:app --host 0.0.0.0 --port 8000 --timeout-keep-alive 300 --loop uvloop --http httptools` |
| 애플리케이션 포트 | 8000 |
| Docker 런타임 이미지 | `python:3.14-slim` |
| Bun 복사 이미지 | `oven/bun:1.3.11` |

### 주요 라이브러리 및 제품

| 구분 | 제품/라이브러리 | 버전 |
| --- | --- | --- |
| API Framework | `fastapi` | 0.136.1 |
| ASGI Server | `uvicorn[standard]` | 0.46.0 |
| OpenAI SDK | `openai` | 2.33.0 |
| AWS SDK | `boto3` | 1.43.1 |
| HTTP Client | `requests` | 2.33.1 |
| Environment | `python-dotenv` | 1.2.2 |
| API Analytics | `api-analytics` | 1.2.7 |
| Test HTTP Client | `httpx` | 0.28.1 |
| Test Framework | `pytest` | 9.0.3 |
| Mermaid | `mermaid` | 11.14.0 |
| DOMPurify | `dompurify` | 3.4.2, override 3.4.0 |
| Linkedom | `linkedom` | 0.18.12 |

### 배포 제품

| 항목 | 내용 |
| --- | --- |
| Kubernetes Namespace | `githubble` |
| Kubernetes Deployment | `gd` |
| Kubernetes Service | `gh-gd` |
| Docker Image Repository | `jjwon1230/githubble-gd` |
| 컨테이너 포트 | 8000 |
| Service Port | 8000 |

## 2. 빌드 시 사용되는 환경 변수 상세

### Jenkins 빌드/배포 환경 변수

`diagram/Jenkinsfile`에서 사용하는 값입니다.

| 변수 | 설명 |
| --- | --- |
| `IMAGE_REPO` | Docker 이미지 저장소. 현재 `jjwon1230/githubble-gd` |
| `IMAGE_TAG` | Jenkins `BUILD_NUMBER`로 생성되는 이미지 태그 |
| `FULL_IMAGE` | `${IMAGE_REPO}:${IMAGE_TAG}` 형식의 최종 이미지 |
| `K8S_NAMESPACE` | 배포 네임스페이스. 현재 `githubble` |
| `K8S_DEPLOYMENT` | Kubernetes Deployment 이름. 현재 `gd` |
| `K8S_CONTAINER` | Deployment 내부 컨테이너 이름. 현재 `app` |
| `WORKSPACE` | Jenkins workspace 경로. Kaniko Dockerfile/context 지정에 사용 |

### 애플리케이션 실행 환경 변수

`diagram/app` 코드, `diagram/SETUP.md`, `diagram/infra/gd-deployment.yaml`에서 참조합니다. 실제 값은 로컬 `.env` 또는 Kubernetes Secret `githubble-secret`에 설정합니다.

| 변수 | 필수 여부 | 설명 |
| --- | --- | --- |
| `OPENAI_BASE_URL` | 선택 | OpenAI 호환 API endpoint. 비어 있으면 SDK 기본 endpoint 사용 |
| `OPENAI_API_KEY` | 필수 | 기본 OpenAI API key |
| `OPENAI_MODEL` | 선택 | 생성 모델. 기본값 `gpt-5.2` |
| `API_ANALYTICS_KEY` | 선택 | API Analytics 연동 key |
| `AWS_ACCESS_KEY_ID` | 선택 | S3 artifact 업로드용 AWS access key |
| `AWS_SECRET_ACCESS_KEY` | 선택 | S3 artifact 업로드용 AWS secret key |
| `AWS_REGION` | 선택 | S3 리전. 예: `ap-northeast-2` |
| `S3_ARTIFACT_BUCKET` | 선택 | 생성 artifact 저장 S3 bucket. 미설정 시 S3 저장 기능 제한 |
| `BE_SERVER_BASE_URL` | 선택 | 생성 완료 artifact를 전달할 BE 서버 기본 URL. 예: `http://localhost:8080/api/v1` |
| `BE_SERVER_TIMEOUT_SECONDS` | 선택 | BE ingest 요청 timeout. 기본값 `60` |
| `HOST` | 로컬 실행용 | 로컬 서버 host. 예: `0.0.0.0` |
| `PORT` | 로컬 실행용 | 로컬 서버 port. 예: `8000` |
| `ENVIRONMENT` | 로컬 실행용 | 실행 환경. 예: `development` |
| `ALLOW_LIVE_STORAGE_IN_TESTS` | 테스트용 | `1`이 아니면 테스트에서 live storage 관련 환경 변수를 비움 |

### 요청 단위로 사용되는 주요 값

`/generate/cost`, `/generate/stream` 요청 body에서 사용합니다.

| 필드 | 설명 |
| --- | --- |
| `username` | GitHub repository owner |
| `repo` | GitHub repository name |
| `commitSha` | 분석 대상 commit SHA |
| `githubPat` | GitHub Personal Access Token |

## 3. 배포 시 특이사항

1. Jenkins는 Kubernetes agent를 사용하며, `kaniko` 컨테이너로 Docker 이미지를 빌드하고 Docker Hub에 push합니다.
2. Dockerfile 경로는 `${WORKSPACE}/diagram/Dockerfile`, build context는 `${WORKSPACE}/diagram`입니다.
3. Docker build 과정에서 `uv sync --frozen --no-dev --no-install-project`로 Python 런타임 의존성을 설치합니다.
4. Docker build 과정에서 `bun install --production --frozen-lockfile`로 Mermaid validator 런타임 의존성을 설치합니다.
5. 배포 단계에서는 `diagram/infra/gd-deployment.yaml`, `diagram/infra/gd-service.yaml`을 적용한 뒤 `kubectl set image`로 Jenkins 빌드 번호 태그 이미지를 반영합니다.
6. `kubectl rollout status deployment/gd -n githubble`로 rollout 완료 여부를 확인합니다.
7. Kubernetes Secret 이름은 `githubble-secret`이며, OpenAI, AWS S3, BE 서버 연동 환경 변수를 이 Secret에서 주입합니다.
8. Service `gh-gd`는 `port: 8000`에서 컨테이너 `targetPort: 8000`으로 트래픽을 전달합니다.
9. Mermaid 검증은 Bun 기반 스크립트에 의존하므로, 로컬 실행 및 테스트 환경에도 Bun 설치와 `bun install`이 필요합니다.
10. 현재 코드 기준 private repository 요청은 지원하지 않으며, GitHub metadata에서 private repo로 확인되면 생성 전에 차단됩니다.
11. S3 설정이 없으면 생성 자체는 진행될 수 있으나 artifact 저장 결과는 skipped/failed로 처리될 수 있습니다.
12. 생성 완료 후 BE ingest 서버로 artifact JSON body를 POST하며, `BE_SERVER_BASE_URL` 미설정 시 ingest 전송은 구성되지 않습니다.

## 4. DB 접속 정보 등 프로젝트에 활용되는 주요 계정 및 프로퍼티 정의 파일 목록

### 주요 설정 파일

| 파일 | 설명 |
| --- | --- |
| `diagram/pyproject.toml` | Python 프로젝트 메타데이터, Python 버전, 런타임/개발 의존성 |
| `diagram/uv.lock` | uv lockfile |
| `diagram/.python-version` | Python 3.14 지정 |
| `diagram/package.json` | Bun/Node 패키지와 Mermaid validator 의존성 |
| `diagram/bun.lock` | Bun lockfile |
| `diagram/Dockerfile` | Python 3.14, uv, Bun 기반 컨테이너 빌드 및 실행 설정 |
| `diagram/Jenkinsfile` | Jenkins 빌드, 이미지 push, Kubernetes 배포 파이프라인 |
| `diagram/infra/gd-deployment.yaml` | Diagram Kubernetes Deployment 및 Secret 환경 변수 정의 |
| `diagram/infra/gd-service.yaml` | Diagram Kubernetes Service 정의 |
| `diagram/.env` | 로컬 실행용 환경 변수 파일. Secret 값 포함 가능 |
| `diagram/SETUP.md` | 로컬 실행, 환경 변수, S3, BE ingest, 테스트 안내 |
| `diagram/SERVICE_FLOW.md` | 서비스 흐름 설명 문서 |

### DB 접속 정보

Diagram 프로젝트 자체에는 DB 접속 설정이 없습니다. 생성 결과 저장과 후처리는 아래 외부 연동을 통해 수행합니다.

| 구분 | 설정 키/변수 | 설명 |
| --- | --- | --- |
| Artifact 저장소 | `S3_ARTIFACT_BUCKET`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION` | 생성된 diagram artifact JSON을 S3에 저장 |
| BE ingest 연동 | `BE_SERVER_BASE_URL`, `BE_SERVER_TIMEOUT_SECONDS` | 생성 완료 후 BE 서버의 ingest API로 artifact 전달 |
| OpenAI 호환 API | `OPENAI_BASE_URL`, `OPENAI_API_KEY`, `OPENAI_MODEL` | diagram 생성 모델 호출 |
| GitHub 요청 인증 | `githubPat` | 요청 body로 전달되는 GitHub Personal Access Token |

### 주요 API 및 확인 URL

| 항목 | 값 |
| --- | --- |
| Health Check | `GET /healthz` |
| Swagger UI | `GET /docs` |
| 예상 비용 조회 | `POST /generate/cost` |
| 다이어그램 생성 스트림 | `POST /generate/stream` |
