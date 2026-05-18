# BE 빌드 및 배포 정리

## 백엔드 서버 실행 순서

백엔드 서버는 Diagram 서버, 환경 변수, DB가 준비된 뒤 실행합니다.

1. Diagram 서버를 먼저 실행합니다.

   `be` 서버는 Diagram 서버와 연동하므로 `diagram` 프로젝트 서버가 먼저 떠 있어야 합니다. Diagram 서버 실행 후 `AI_SERVER_BASE_URL`, `AI_SERVER_GENERATE_PATH`에 연결 가능한 주소와 path를 설정합니다.

2. `be/.env` 파일을 작성합니다.

   `be/src/main/resources/application.properties`에서 참조하는 환경 변수를 `be/.env`에 설정합니다. 주요 항목은 PostgreSQL/pgvector, Neo4j, GitHub OAuth, OpenAI 호환 API, Diagram 서버, S3, JWT, FE 연동 값입니다.

   ```env
   PGVECTOR_URL=
   PGVECTOR_USER=
   PGVECTOR_PASSWORD=

   NEO4J_URL=
   NEO4J_USER=
   NEO4J_PASSWORD=

   GH_CLIENT_ID=
   GH_CLIENT_SECRET=
   GH_REDIRECT_URI=

   OPENAI_BASE_URL=
   OPENAI_API_KEY=

   AI_SERVER_BASE_URL=
   AI_SERVER_GENERATE_PATH=

   AWS_ACCESS_KEY_ID=
   AWS_SECRET_ACCESS_KEY=
   AWS_REGION=ap-northeast-2
   S3_ARTIFACT_BUCKET=

   JWT_SECRET=
   FE_BASEURL=
   FE_LANDING_PAGE=
   ```

3. Docker Compose로 DB를 실행합니다.

   `be` 디렉터리에서 PostgreSQL/pgvector와 Neo4j 컨테이너를 올립니다.

   ```powershell
   cd C:\Users\SSAFY\Desktop\A305\be
   docker compose -f db-docker-compose.yml up -d
   ```

   실행되는 DB는 PostgreSQL/pgvector(`5432`)와 Neo4j HTTP/Bolt(`7474`, `7687`)입니다.

4. jar 파일을 생성한 뒤 Java 백엔드 서버를 실행합니다.

   로컬 Gradle Wrapper로 실행 가능한 jar 파일을 먼저 생성합니다.

   ```powershell
   cd C:\Users\SSAFY\Desktop\A305\be
   .\gradlew.bat clean bootJar
   ```

   생성된 jar 파일을 실행합니다. 이때 코드나 `application.properties`를 수정하지 않고, 실행 옵션으로 `be/.env` 파일을 Spring 설정 파일처럼 읽도록 지정합니다.

   ```powershell
   java -jar .\build\libs\be-0.0.1-SNAPSHOT.jar "--spring.config.import=optional:file:.env[.properties]"
   ```

   서버는 기본적으로 `8080` 포트에서 실행되며, API servlet path는 `/api`입니다.

## 1. 사용한 JVM, 웹서버, WAS 제품 종류와 설정 값, 버전

### 개발 및 빌드 환경

| 항목 | 내용 |
| --- | --- |
| 프로젝트 경로 | `be` |
| 언어 | Java |
| JDK/JVM | Java 21 |
| 빌드 도구 | Gradle Wrapper |
| Gradle 버전 | 8.14.4 |
| Spring Boot | 3.5.13 |
| Dependency Management Plugin | 1.1.7 |
| IDE | IntelliJ IDEA 2025.3.3 |

### 웹서버/WAS

| 항목 | 내용 |
| --- | --- |
| WAS | Spring Boot 내장 Tomcat |
| 애플리케이션 포트 | 8080 |
| API Servlet Path | `/api` |
| Docker 런타임 이미지 | `eclipse-temurin:21-jre` |
| Docker 빌드 이미지 | `gradle:8.14.3-jdk21` |

### 주요 라이브러리 및 제품

| 구분 | 제품/라이브러리 | 버전 또는 설정 |
| --- | --- | --- |
| Web MVC | `spring-boot-starter-web` | Spring Boot BOM 관리 |
| WebFlux | `spring-boot-starter-webflux` | Spring Boot BOM 관리 |
| JPA | `spring-boot-starter-data-jpa` | Spring Boot BOM 관리 |
| Neo4j | `spring-boot-starter-data-neo4j` | Spring Boot BOM 관리 |
| PostgreSQL Driver | `org.postgresql:postgresql` | Spring Boot BOM 관리 |
| LangChain4j | `langchain4j`, `langchain4j-open-ai` | 1.13.0 |
| LangChain4j pgvector | `langchain4j-pgvector` | 1.13.0-beta23 |
| Resilience4j | `resilience4j-spring-boot3`, `resilience4j-reactor` | 2.2.0 |
| AWS S3 SDK | `software.amazon.awssdk:s3` | 2.29.52 |
| OpenAPI UI | `springdoc-openapi-starter-webmvc-ui` | 2.8.14 |
| JWT | `jjwt-api`, `jjwt-impl`, `jjwt-jackson` | 0.12.6 |

### DB 및 외부 제품

| 항목 | 제품/버전 | 설정 |
| --- | --- | --- |
| PostgreSQL + pgvector | `pgvector/pgvector:0.8.2-pg18-trixie` | 로컬 compose 기준 `5432:5432` |
| Neo4j | `neo4j:2026.03.1` | HTTP `7474`, Bolt `7687` |
| Kubernetes Namespace | `githubble` | `be/infra/*.yaml` |
| Docker Image Repository | `jjwon1230/githubble-be` | Jenkins 빌드 번호를 태그로 사용 |
| Ingress Host | `githubble.site` | `/api` 경로를 `gh-be` 서비스로 라우팅 |

## 2. 빌드 시 사용되는 환경 변수 상세

### Jenkins 빌드/배포 환경 변수

`be/Jenkinsfile`에서 사용하는 값입니다.

| 변수 | 설명 |
| --- | --- |
| `IMAGE_REPO` | Docker 이미지 저장소. 현재 `jjwon1230/githubble-be` |
| `IMAGE_TAG` | Jenkins `BUILD_NUMBER`로 생성되는 이미지 태그 |
| `FULL_IMAGE` | `${IMAGE_REPO}:${IMAGE_TAG}` 형식의 최종 이미지 |
| `K8S_NAMESPACE` | 배포 네임스페이스. 현재 `githubble` |
| `K8S_DEPLOYMENT` | Kubernetes Deployment 이름. 현재 `be` |
| `K8S_CONTAINER` | Deployment 내부 컨테이너 이름. 현재 `app` |
| `WORKSPACE` | Jenkins workspace 경로. Kaniko Dockerfile/context 지정에 사용 |

### 애플리케이션 실행 환경 변수

`be/src/main/resources/application.properties` 및 `be/infra/be-deployment.yaml`에서 참조합니다. 실제 값은 로컬 `.env` 또는 Kubernetes Secret `githubble-secret`에 설정합니다.

| 변수 | 사용처 | 설명 |
| --- | --- | --- |
| `GH_CLIENT_ID` | `github.oauth.client-id` | GitHub OAuth Client ID |
| `GH_CLIENT_SECRET` | `github.oauth.client-secret` | GitHub OAuth Client Secret |
| `GH_REDIRECT_URI` | `github.oauth.redirect-uri` | GitHub OAuth 콜백 URI |
| `GITHUB_API_BASE_URL` | `github.api.base-url` | GitHub API Base URL. 기본값 `https://api.github.com` |
| `GITHUB_API_VERSION` | `github.api.api-version` | GitHub API Version. 기본값 `2026-03-10` |
| `OPENAI_BASE_URL` | Embedding model base URL | OpenAI 호환 embedding API endpoint |
| `OPENAI_API_KEY` | Embedding model API key | OpenAI 호환 embedding API key |
| `PGVECTOR_URL` | `spring.datasource.url` | PostgreSQL/pgvector JDBC URL |
| `PGVECTOR_USER` | `spring.datasource.username` | PostgreSQL 사용자 |
| `PGVECTOR_PASSWORD` | `spring.datasource.password` | PostgreSQL 비밀번호 |
| `NEO4J_URL` | `spring.neo4j.uri` | Neo4j Bolt URI |
| `NEO4J_USER` | `spring.neo4j.authentication.username` | Neo4j 사용자 |
| `NEO4J_PASSWORD` | `spring.neo4j.authentication.password` | Neo4j 비밀번호 |
| `JWT_SECRET` | `jwt.secret` | JWT 서명 secret |
| `FE_BASEURL` | `global.fe-base-url` | 프론트엔드 기본 URL |
| `FE_LANDING_PAGE` | `global.fe-login-success-uri` | 로그인 성공 후 이동 URI |
| `AWS_ACCESS_KEY_ID` | AWS SDK | S3 접근 키 |
| `AWS_SECRET_ACCESS_KEY` | AWS SDK | S3 secret key |
| `AWS_REGION` | `aws.s3.region` | S3 리전. 기본값 `ap-northeast-2` |
| `S3_ARTIFACT_BUCKET` | `aws.s3.bucket` | artifact 저장 S3 bucket |
| `AI_SERVER_BASE_URL` | `ai-server.api.base-url` | Diagram/AI 서버 기본 URL |
| `AI_SERVER_GENERATE_PATH` | `ai-server.api.setup-path` | Diagram/AI 생성 API path |

### 주요 애플리케이션 프로퍼티

| 프로퍼티 | 값 |
| --- | --- |
| `spring.application.name` | `be` |
| `spring.mvc.servlet.path` | `/api` |
| `spring.data.neo4j.database` | `neo4j` |
| `spring.datasource.hikari.maximum-pool-size` | `8` |
| `spring.datasource.hikari.minimum-idle` | `1` |
| `spring.datasource.hikari.connection-timeout` | `10000` |
| `spring.jpa.hibernate.ddl-auto` | `update` |
| `spring.jpa.open-in-view` | `false` |
| `spring.sql.init.mode` | `always` |
| `langchain4j.open-ai.chat-model.model-name` | `gpt-5.2` |
| `langchain4j.open-ai.chat-model.temperature` | `0.2` |
| `langchain4j.open-ai.chat-model.max-tokens` | `4096` |
| `langchain4j.open-ai.chat-model.timeout` | `300s` |
| `langchain4j.open-ai.embedding-model.model-name` | `text-embedding-3-large` |
| `graphrag.embedding.dimension` | `3072` |
| `graphrag.embedding.similarity` | `cosine` |
| `graphrag.retriever.hybridTopK` | `5` |
| `graphrag.retriever.fulltextWeight` | `0.6` |
| `graphrag.retriever.graphWeight` | `0.6` |
| `graphrag.retriever.vectorWeight` | `0.4` |
| `graphrag.context.maxTokens` | `6000` |
| `graphrag.context.maxTokensLarge` | `20000` |
| `graphrag.ingestion.lock-policy` | `block` |
| `graphrag.ingestion.tx-timeout` | `180s` |
| `graphrag.query.timeout` | `90s` |
| `jwt.access-token-expiration-millis` | `3600000` |
| `jwt.refresh-token-expiration-millis` | `1209600000` |
| `jwt.cookie-secure` | `true` |
| `jwt.cookie-same-site` | `None` |

## 3. 배포 시 특이사항

1. Jenkins는 Kubernetes agent를 사용하며, `kaniko` 컨테이너로 Docker 이미지를 빌드하고 Docker Hub에 push합니다.
2. Dockerfile 경로는 `${WORKSPACE}/be/Dockerfile`, build context는 `${WORKSPACE}/be`입니다.
3. 배포 단계에서는 `be/infra/be-deployment.yaml`, `be/infra/be-service.yaml`을 적용한 뒤 `kubectl set image`로 Jenkins 빌드 번호 태그 이미지를 반영합니다.
4. `kubectl rollout status deployment/be -n githubble`로 rollout 완료 여부를 확인합니다.
5. Kubernetes Secret 이름은 `githubble-secret`이며, Deployment의 환경 변수는 모두 이 Secret에서 주입됩니다.
6. Service `gh-be`는 `port: 80`에서 컨테이너 `targetPort: 8080`으로 트래픽을 전달합니다.
7. Ingress는 `githubble.site/api` 요청을 `gh-be:80`으로 라우팅합니다.
8. TLS는 `cert-manager.io/cluster-issuer: letsencrypt` annotation과 `gh-tls` secret을 사용합니다.
9. 로컬 DB 실행이 필요한 경우 `be/db-docker-compose.yml`로 PostgreSQL/pgvector와 Neo4j를 실행할 수 있습니다.
10. `application.properties`에 민감 정보가 직접 들어가지 않도록 실제 배포에서는 Secret 또는 환경 변수로 관리해야 합니다.

## 4. DB 접속 정보 등 프로젝트에 활용되는 주요 계정 및 프로퍼티 정의 파일 목록

### 주요 설정 파일

| 파일 | 설명 |
| --- | --- |
| `be/build.gradle` | Java/Spring Boot/라이브러리 버전과 빌드 설정 |
| `be/settings.gradle` | Gradle root project 이름 `githubble` |
| `be/gradle/wrapper/gradle-wrapper.properties` | Gradle Wrapper 8.14.4 설정 |
| `be/src/main/resources/application.properties` | Spring, DB, OAuth, AI, S3, JWT, GraphRAG 프로퍼티 |
| `be/Dockerfile` | 멀티 스테이지 Docker 빌드 및 런타임 설정 |
| `be/Jenkinsfile` | Jenkins 빌드, 이미지 push, Kubernetes 배포 파이프라인 |
| `be/infra/be-deployment.yaml` | BE Kubernetes Deployment 및 Secret 환경 변수 정의 |
| `be/infra/be-service.yaml` | BE Kubernetes Service 정의 |
| `be/infra/ingress.yaml` | Ingress host/path/TLS 라우팅 정의 |
| `be/db-docker-compose.yml` | 로컬 PostgreSQL/pgvector, Neo4j 실행 설정 |
| `be/docs/init.sql` | 로컬 PostgreSQL DB 생성 및 pgvector extension 생성 |
| `be/src/main/resources/schema.sql` | 애플리케이션 초기 schema 및 pgvector/pgcrypto extension 정의 |
| `be/.env` | 로컬 실행용 환경 변수 파일. Secret 값 포함 가능 |

### DB 접속 관련 항목

| 구분 | 설정 키/변수 | 설명 |
| --- | --- | --- |
| PostgreSQL JDBC URL | `PGVECTOR_URL` | `spring.datasource.url`에 매핑 |
| PostgreSQL 사용자 | `PGVECTOR_USER` | `spring.datasource.username`에 매핑 |
| PostgreSQL 비밀번호 | `PGVECTOR_PASSWORD` | `spring.datasource.password`에 매핑 |
| PostgreSQL DB 초기화 | `be/docs/init.sql` | `githubble` DB 생성, `vector` extension 생성 |
| PostgreSQL schema | `be/src/main/resources/schema.sql` | `app_user`, `github_repository`, `graphrag_embeddings`, feedback 테이블 등 |
| Neo4j URI | `NEO4J_URL` | `spring.neo4j.uri`에 매핑 |
| Neo4j 사용자 | `NEO4J_USER` | `spring.neo4j.authentication.username`에 매핑 |
| Neo4j 비밀번호 | `NEO4J_PASSWORD` | `spring.neo4j.authentication.password`에 매핑 |
| Neo4j Database | `spring.data.neo4j.database` | `neo4j` |

### 주요 계정/외부 연동 항목

| 구분 | 설정 키/변수 |
| --- | --- |
| GitHub OAuth | `GH_CLIENT_ID`, `GH_CLIENT_SECRET`, `GH_REDIRECT_URI` |
| GitHub API | `GITHUB_API_BASE_URL`, `GITHUB_API_VERSION` |
| OpenAI 호환 API | `OPENAI_BASE_URL`, `OPENAI_API_KEY` |
| AI/Diagram 서버 | `AI_SERVER_BASE_URL`, `AI_SERVER_GENERATE_PATH` |
| AWS S3 | `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`, `S3_ARTIFACT_BUCKET` |
| JWT | `JWT_SECRET` |
| FE 연동 | `FE_BASEURL`, `FE_LANDING_PAGE` |
