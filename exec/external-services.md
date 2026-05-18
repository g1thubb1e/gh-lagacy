# 외부 서비스 정보 정리

본 문서는 `be`, `diagram` 프로젝트에서 사용하는 외부 서비스의 가입 및 활용에 필요한 정보를 정리한 문서입니다.

실제 secret 값은 문서에 기재하지 않고, 필요한 계정/키 이름과 설정 위치만 정리합니다.

## 1. 전체 외부 서비스 요약

| 서비스 | 사용 프로젝트 | 사용 목적 | 필요한 정보 |
| --- | --- | --- | --- |
| GitHub OAuth | `be` | 소셜 로그인, 사용자 GitHub access token 발급 | OAuth App Client ID, Client Secret, Redirect URI |
| GitHub REST API | `be`, `diagram` | 저장소 메타데이터, 브랜치, 트리, README, 사용자 정보 조회 | GitHub access token 또는 Personal Access Token |
| OpenAI 호환 API | `be`, `diagram` | LLM 응답 생성, embedding 생성, diagram 생성 | Base URL, API Key, Model Name |
| AWS S3 | `be`, `diagram` | 생성된 diagram artifact 저장 및 조회 | AWS Access Key, Secret Key, Region, Bucket |
| Docker Hub | `be`, `diagram` | 빌드된 Docker 이미지 저장소 | Docker Hub 계정, repository, push 권한 |
| Kubernetes | `be`, `diagram` | 서비스 배포 및 secret 주입 | Namespace, Deployment, Service, Secret |
| Jenkins | `be`, `diagram` | CI/CD 파이프라인 실행 | Jenkins 접근 계정, Kubernetes service account, Docker config secret |
| Let's Encrypt / cert-manager | `be` | HTTPS 인증서 발급 | ClusterIssuer, domain, TLS secret |
| API Analytics | `diagram` | FastAPI 요청 분석 미들웨어 | API Analytics Key |

## 2. GitHub OAuth

### 사용 위치

| 프로젝트 | 파일 |
| --- | --- |
| `be` | `be/src/main/resources/application.properties` |
| `be` | `be/src/main/java/com/ssafy/githubble/domain/auth/client/GithubOAuthClient.java` |
| `be` | `be/infra/be-deployment.yaml` |

### 사용 목적

GitHub 소셜 로그인에 사용합니다. 사용자가 GitHub OAuth 인증을 완료하면 authorization code를 access token으로 교환하고, 해당 token으로 GitHub 사용자 정보와 이메일 정보를 조회합니다.

### 가입 및 설정 필요 정보

GitHub Developer Settings에서 OAuth App을 생성해야 합니다.

| 항목 | 설명 |
| --- | --- |
| Application name | 서비스 이름. 예: `githubble` |
| Homepage URL | 서비스 기본 URL |
| Authorization callback URL | GitHub 로그인 후 redirect될 URI |
| Client ID | `GH_CLIENT_ID`로 설정 |
| Client Secret | `GH_CLIENT_SECRET`로 설정 |
| Redirect URI | `GH_REDIRECT_URI`로 설정 |

### 환경 변수

| 환경 변수 | 설명 |
| --- | --- |
| `GH_CLIENT_ID` | GitHub OAuth App Client ID |
| `GH_CLIENT_SECRET` | GitHub OAuth App Client Secret |
| `GH_REDIRECT_URI` | OAuth callback URI |

### 관련 프로퍼티

```properties
github.oauth.client-id=${GH_CLIENT_ID}
github.oauth.client-secret=${GH_CLIENT_SECRET}
github.oauth.redirect-uri=${GH_REDIRECT_URI}
github.oauth.authorize-url=https://github.com/login/oauth/authorize
github.oauth.scope=read:user user:email
```

### 사용 API

| API | 용도 |
| --- | --- |
| `https://github.com/login/oauth/access_token` | authorization code를 access token으로 교환 |
| `https://api.github.com/user` | 사용자 기본 정보 조회 |
| `https://api.github.com/user/emails` | 사용자 이메일 조회 |
| `https://api.github.com/applications/{clientId}/grant` | GitHub authorization revoke |

## 3. GitHub REST API 및 Personal Access Token

### 사용 위치

| 프로젝트 | 파일 |
| --- | --- |
| `be` | `be/src/main/java/com/ssafy/githubble/domain/github/client/GitHubApiClient.java` |
| `be` | `be/src/main/java/com/ssafy/githubble/domain/profile/client/GithubProfileClient.java` |
| `be` | `be/src/main/java/com/ssafy/githubble/domain/profile/client/GithubContributionClient.java` |
| `diagram` | `diagram/app/generate/generate_gateway.py` |
| `diagram` | `diagram/app/generate/generate_dto.py` |

### 사용 목적

GitHub repository 분석과 사용자 프로필 조회에 사용합니다.

`be`는 OAuth로 발급받은 GitHub access token을 사용해 GitHub API를 호출합니다. `diagram`은 `/generate/cost`, `/generate/stream` 요청 body로 전달받은 `githubPat`를 사용해 repository metadata, commit tree, file tree, README를 조회합니다.

### 가입 및 설정 필요 정보

| 항목 | 설명 |
| --- | --- |
| GitHub 계정 | OAuth App 생성 및 PAT 발급에 필요 |
| Personal Access Token | `diagram` 생성 요청 시 `githubPat`로 전달 |
| GitHub API Base URL | 기본값 `https://api.github.com` |
| GitHub API Version | 기본값 `2026-03-10` |

### BE 환경 변수 및 프로퍼티

| 환경 변수 | 설명 |
| --- | --- |
| `GITHUB_API_BASE_URL` | GitHub API Base URL. 기본값 `https://api.github.com` |
| `GITHUB_API_VERSION` | GitHub API Version. 기본값 `2026-03-10` |

```properties
github.api.base-url=${GITHUB_API_BASE_URL:https://api.github.com}
github.api.api-version=${GITHUB_API_VERSION:2026-03-10}
```

### Diagram 요청 필드

| 필드 | 설명 |
| --- | --- |
| `username` | GitHub repository owner |
| `repo` | GitHub repository name |
| `commitSha` | 분석할 commit SHA |
| `githubPat` | GitHub Personal Access Token |

### Diagram에서 호출하는 GitHub API

| API | 용도 |
| --- | --- |
| `/repos/{owner}/{repo}` | repository metadata 조회 |
| `/repos/{owner}/{repo}/git/commits/{commitSha}` | commit tree SHA 조회 |
| `/repos/{owner}/{repo}/git/trees/{treeSha}?recursive=1` | repository file tree 조회 |
| `/repos/{owner}/{repo}/readme?ref={commitSha}` | README 조회 |

### 주의사항

현재 `diagram` 프로젝트는 private repository 생성을 지원하지 않습니다. GitHub metadata에서 private repository로 확인되면 생성 전에 차단됩니다.

## 4. OpenAI 호환 API

### 사용 위치

| 프로젝트 | 파일 |
| --- | --- |
| `be` | `be/src/main/resources/application.properties` |
| `be` | `be/src/main/java/com/ssafy/githubble/domain/ai/config/ModelConfig.java` |
| `diagram` | `diagram/app/ai/ai_service.py` |
| `diagram` | `diagram/app/ai/ai_config.py` |

### 사용 목적

| 프로젝트 | 용도 |
| --- | --- |
| `be` | GraphRAG 질의 응답, routing, RAG judge, embedding 생성 |
| `diagram` | repository 설명 생성, graph 구조 생성, Mermaid diagram 생성 |

### 가입 및 설정 필요 정보

OpenAI 또는 OpenAI 호환 API 제공 서비스의 계정과 API key가 필요합니다.

| 항목 | 설명 |
| --- | --- |
| Base URL | OpenAI 또는 OpenAI 호환 endpoint |
| API Key | 모델 호출 권한이 있는 API key |
| Chat Model | 기본 생성 모델. 현재 `gpt-5.2` 사용 |
| Embedding Model | `be`에서 `text-embedding-3-large` 사용 |

### BE 관련 설정

`be`는 chat model과 embedding model을 사용합니다.

| 설정 | 값 또는 환경 변수 |
| --- | --- |
| Chat model base URL | `langchain4j.open-ai.chat-model.base-url` |
| Chat model API key | `langchain4j.open-ai.chat-model.api-key` |
| Chat model name | `gpt-5.2` |
| Embedding base URL | `OPENAI_BASE_URL` |
| Embedding API key | `OPENAI_API_KEY` |
| Embedding model name | `text-embedding-3-large` |
| Embedding dimension | `3072` |

```properties
langchain4j.open-ai.embedding-model.base-url=${OPENAI_BASE_URL}
langchain4j.open-ai.embedding-model.api-key=${OPENAI_API_KEY}
langchain4j.open-ai.embedding-model.model-name=text-embedding-3-large
```

### Diagram 관련 설정

| 환경 변수 | 설명 |
| --- | --- |
| `OPENAI_BASE_URL` | OpenAI 호환 API endpoint. 선택값 |
| `OPENAI_API_KEY` | OpenAI API key. 필수 |
| `OPENAI_MODEL` | 생성 모델. 기본값 `gpt-5.2` |

### 주의사항

API key는 `.env` 또는 Kubernetes Secret으로만 관리하고, repository에 직접 commit하지 않아야 합니다. 모델 호출량에 따라 비용이 발생할 수 있으므로 운영 key와 테스트 key를 분리하는 것이 좋습니다.

## 5. AWS S3

### 사용 위치

| 프로젝트 | 파일 |
| --- | --- |
| `be` | `be/src/main/resources/application.properties` |
| `be` | `be/src/main/java/com/ssafy/githubble/global/config/S3Config.java` |
| `be` | `be/src/main/java/com/ssafy/githubble/global/properties/S3Properties.java` |
| `diagram` | `diagram/app/generate/generate_repository.py` |
| `diagram` | `diagram/SETUP.md` |

### 사용 목적

생성된 diagram artifact JSON을 S3에 저장하고, 저장된 artifact를 BE와 Diagram 서버에서 활용합니다.

### 가입 및 설정 필요 정보

AWS 계정과 S3 bucket이 필요합니다.

| 항목 | 설명 |
| --- | --- |
| AWS IAM User 또는 Role | S3 접근 권한 필요 |
| Access Key ID | `AWS_ACCESS_KEY_ID` |
| Secret Access Key | `AWS_SECRET_ACCESS_KEY` |
| Region | 예: `ap-northeast-2` |
| S3 Bucket | artifact 저장 bucket |
| S3 권한 | `s3:GetObject`, `s3:PutObject` 권한 필요 |

### 환경 변수

| 환경 변수 | 설명 |
| --- | --- |
| `AWS_ACCESS_KEY_ID` | AWS access key |
| `AWS_SECRET_ACCESS_KEY` | AWS secret key |
| `AWS_REGION` | AWS region. 기본값 `ap-northeast-2` |
| `S3_ARTIFACT_BUCKET` | artifact 저장 bucket |

### 저장 경로

현재 artifact 저장 key 형식은 다음과 같습니다.

```text
gh/{username}/{repo}.json
```

예시:

```text
s3://{S3_ARTIFACT_BUCKET}/gh/{username}/{repo}.json
```

### 주의사항

`diagram`에서는 `S3_ARTIFACT_BUCKET`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`이 모두 있어야 S3 저장소가 구성된 것으로 판단합니다. 설정이 없으면 artifact 저장 단계가 실패하거나 skip될 수 있습니다.

`be`의 S3 client는 AWS SDK `DefaultCredentialsProvider`를 사용하므로, 환경 변수 또는 배포 환경의 credential provider chain을 통해 AWS credential이 주입되어야 합니다.

## 6. Docker Hub

### 사용 위치

| 프로젝트 | 파일 |
| --- | --- |
| `be` | `be/Jenkinsfile` |
| `diagram` | `diagram/Jenkinsfile` |

### 사용 목적

Jenkins에서 Kaniko로 Docker 이미지를 빌드한 뒤 Docker Hub repository에 push합니다. Kubernetes 배포 시 해당 이미지를 사용합니다.

### 가입 및 설정 필요 정보

| 항목 | 설명 |
| --- | --- |
| Docker Hub 계정 | 이미지 repository 생성 및 push 권한 필요 |
| Docker config secret | Kubernetes secret `dockerhub-secret` |
| BE 이미지 repository | `jjwon1230/githubble-be` |
| Diagram 이미지 repository | `jjwon1230/githubble-gd` |

### Jenkins 설정

Jenkins Kubernetes agent의 Kaniko 컨테이너는 `/kaniko/.docker/config.json`에 Docker Hub 인증 정보를 mount합니다.

```yaml
secretName: dockerhub-secret
items:
  - key: .dockerconfigjson
    path: config.json
```

### 이미지 태그

Jenkins `BUILD_NUMBER`를 Docker image tag로 사용합니다.

```text
{IMAGE_REPO}:{BUILD_NUMBER}
```

## 7. Jenkins

### 사용 위치

| 프로젝트 | 파일 |
| --- | --- |
| `be` | `be/Jenkinsfile` |
| `diagram` | `diagram/Jenkinsfile` |
| `be` | `be/infra/ingress.yaml` |

### 사용 목적

GitLab/Git repository checkout 후 Docker image build, push, Kubernetes 배포를 자동화합니다.

### 가입 및 설정 필요 정보

| 항목 | 설명 |
| --- | --- |
| Jenkins 접근 계정 | pipeline 실행 및 관리 |
| Git 저장소 credential | `checkout scm` 수행에 필요 |
| Kubernetes service account | 현재 `jenkins` 사용 |
| Docker Hub secret | `dockerhub-secret` |
| kubectl 권한 | `githubble` namespace에 apply, set image, rollout status 권한 필요 |

### Jenkins 접근 도메인

Ingress 기준 Jenkins는 다음 host로 라우팅됩니다.

```text
jenkins.githubble.site
```

## 8. Kubernetes

### 사용 위치

| 프로젝트 | 파일 |
| --- | --- |
| `be` | `be/infra/be-deployment.yaml` |
| `be` | `be/infra/be-service.yaml` |
| `be` | `be/infra/ingress.yaml` |
| `diagram` | `diagram/infra/gd-deployment.yaml` |
| `diagram` | `diagram/infra/gd-service.yaml` |

### 사용 목적

BE 서버와 Diagram 서버를 컨테이너로 배포하고, Kubernetes Secret으로 외부 서비스 key를 주입합니다.

### 배포 리소스

| 항목 | BE | Diagram |
| --- | --- | --- |
| Namespace | `githubble` | `githubble` |
| Deployment | `be` | `gd` |
| Container name | `app` | `app` |
| Service | `gh-be` | `gh-gd` |
| Container port | `8080` | `8000` |
| Service port | `80` | `8000` |

### Secret

외부 서비스 key는 Kubernetes Secret `githubble-secret`으로 주입합니다.

| Secret key | 사용 프로젝트 |
| --- | --- |
| `GH_CLIENT_ID` | `be` |
| `GH_CLIENT_SECRET` | `be` |
| `GH_REDIRECT_URI` | `be` |
| `OPENAI_BASE_URL` | `be`, `diagram` |
| `OPENAI_API_KEY` | `be`, `diagram` |
| `PGVECTOR_URL` | `be` |
| `PGVECTOR_USER` | `be` |
| `PGVECTOR_PASSWORD` | `be` |
| `NEO4J_URL` | `be` |
| `NEO4J_USER` | `be` |
| `NEO4J_PASSWORD` | `be` |
| `JWT_SECRET` | `be` |
| `FE_BASEURL` | `be` |
| `FE_LANDING_PAGE` | `be` |
| `AWS_ACCESS_KEY_ID` | `be`, `diagram` |
| `AWS_SECRET_ACCESS_KEY` | `be`, `diagram` |
| `AWS_REGION` | `be`, `diagram` |
| `S3_ARTIFACT_BUCKET` | `be`, `diagram` |
| `AI_SERVER_BASE_URL` | `be` |
| `AI_SERVER_GENERATE_PATH` | `be` |
| `BE_SERVER_BASE_URL` | `diagram` |
| `BE_SERVER_TIMEOUT_SECONDS` | `diagram` |

## 9. Let's Encrypt 및 cert-manager

### 사용 위치

| 프로젝트 | 파일 |
| --- | --- |
| `be` | `be/infra/ingress.yaml` |
| `be` | `be/infra/cluster-issuer.yaml` |

### 사용 목적

Ingress HTTPS 인증서 발급에 사용합니다.

### 설정 정보

| 항목 | 값 |
| --- | --- |
| ClusterIssuer | `letsencrypt` |
| Service domain | `githubble.site` |
| Jenkins domain | `jenkins.githubble.site` |
| Service TLS secret | `gh-tls` |
| Jenkins TLS secret | `jenkins-tls` |

### 주의사항

도메인의 DNS가 Kubernetes Ingress controller로 연결되어 있어야 인증서 발급이 정상 동작합니다.

## 10. API Analytics

### 사용 위치

| 프로젝트 | 파일 |
| --- | --- |
| `diagram` | `diagram/app/main.py` |
| `diagram` | `diagram/pyproject.toml` |

### 사용 목적

FastAPI 요청 분석 미들웨어로 사용합니다.

### 가입 및 설정 필요 정보

| 항목 | 설명 |
| --- | --- |
| API Analytics 계정 | 분석 dashboard 사용 시 필요 |
| API Key | `API_ANALYTICS_KEY` 환경 변수로 설정 |

### 환경 변수

| 환경 변수 | 설명 |
| --- | --- |
| `API_ANALYTICS_KEY` | 값이 있을 때만 FastAPI Analytics middleware가 활성화됨 |

## 11. 내부 서버 간 연동 정보

외부 가입 서비스는 아니지만, `be`와 `diagram` 서버가 서로 호출하기 위해 필요한 endpoint입니다.

### BE에서 Diagram 호출

| 항목 | 설명 |
| --- | --- |
| `AI_SERVER_BASE_URL` | Diagram 서버 base URL |
| `AI_SERVER_GENERATE_PATH` | Diagram 생성 API path |

### Diagram에서 BE ingest 호출

| 항목 | 설명 |
| --- | --- |
| `BE_SERVER_BASE_URL` | BE 서버 base URL |
| `BE_SERVER_TIMEOUT_SECONDS` | ingest 요청 timeout. 기본값 `60` |
| Ingest path | `/ingest` |

## 12. 외부 패키지 저장소

코드 컴파일 및 Docker image build 과정에서 다음 외부 패키지 저장소를 사용합니다.

| 저장소 | 사용 프로젝트 | 용도 |
| --- | --- | --- |
| Maven Central | `be` | Gradle Java 의존성 다운로드 |
| Gradle Distribution | `be` | Gradle Wrapper 8.14.4 다운로드 |
| PyPI | `diagram` | `uv` 및 Python 의존성 다운로드 |
| npm/Bun registry | `diagram` | Mermaid validator 관련 Node/Bun 의존성 다운로드 |
| Docker Hub | `be`, `diagram` | base image pull 및 서비스 image push |

## 13. 관리 원칙

1. API key, OAuth secret, DB password, AWS secret은 repository에 commit하지 않습니다.
2. 로컬 실행은 `.env`, 운영 배포는 Kubernetes Secret `githubble-secret`을 기준으로 관리합니다.
3. Docker Hub 인증 정보는 `dockerhub-secret`에 저장합니다.
4. GitHub PAT는 요청 시에만 전달하고 서버 로그에 남지 않도록 주의합니다.
5. OpenAI 호환 API와 S3는 사용량에 따라 비용이 발생할 수 있으므로 운영 key와 테스트 key를 분리합니다.
6. 외부 서비스 key를 교체한 경우 Jenkins/Kubernetes Secret과 로컬 `.env`를 함께 갱신합니다.
