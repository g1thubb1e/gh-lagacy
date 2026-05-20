# Frontend 빌드 및 배포 가이드

## 1. 사용된 환경 및 기술 스택 (버전 및 설정)

*   **런타임 환경**: Node.js 24 (`node:24-alpine` 기반 빌드)
*   **프레임워크**: React 19.2.5, Vite 8.0.9 (TypeScript 5.x 기반)
*   **웹 서버 (정적 파일 서빙)**: Nginx 1.27-alpine
*   **패키지 매니저**: pnpm (`corepack` 활용하여 의존성 설치)
*   **사용 IDE**: Visual Studio Code (프로젝트 내 `.vscode` 디렉토리 설정 활용)
*   **주요 라이브러리**: Three.js, TailwindCSS 4, Zustand, React Query 등 (`package.json` 참조)

---

## 2. 빌드 시 사용되는 환경 변수

*   **`VITE_API_BASE_URL`**
    *   **역할**: 프론트엔드 어플리케이션이 백엔드 API와 통신하기 위한 베이스 URL입니다.
    *   **설정 방식**: 배포 환경에서는 Jenkins Pipeline (`Jenkinsfile`)을 통해 Docker 이미지를 빌드할 때 Kaniko의 `--build-arg=VITE_API_BASE_URL` 파라미터로 동적 주입됩니다.
    *   **로컬 환경 참고**: 로컬 개발 시에는 `.env.local` 파일에 정의된 값(`https://githubble.site/api`)이 기본적으로 활용됩니다.

---

## 3. 배포 시 특이사항

*   **CI/CD 자동화 파이프라인**: Jenkins를 사용하며 `Jenkinsfile`에 파이프라인이 정의되어 있습니다.
*   **컨테이너 이미지 빌드**: Kubernetes Pod 내에서 **Kaniko**(`gcr.io/kaniko-project/executor`)를 사용하여 데몬(Daemon) 없이 안전하게 Docker 이미지를 빌드하고 레지스트리에 푸시합니다.
*   **Kubernetes 배포 프로세스**:
    *   **배포 네임스페이스**: `githubble`
    *   **리소스 정의**: `infra/fe-deployment.yaml`, `infra/fe-service.yaml`
    *   Jenkins 파이프라인에서 빌드 후 `kubectl apply`를 통해 리소스를 갱신하고, `kubectl set image deployment/gh-fe` 커맨드를 사용하여 롤링 업데이트를 수행합니다.

---

## 4. 주요 프로퍼티 및 계정 정보 정의 파일 목록

*   **`.env.local`**: 로컬 개발 시 필요한 환경 변수 (예: `VITE_API_BASE_URL`)가 정의되어 있습니다. 
*   **`package.json`**: 프로젝트 스크립트(`dev`, `build`, `test` 등) 및 라이브러리 의존성 정보가 명시되어 있습니다.
*   **`vite.config.ts`**: Vite 번들러 및 빌드 관련 상세 설정이 정의되어 있습니다.
*   **`Dockerfile` / `nginx.conf`**: 배포 환경에 맞춰 빌드 프로세스와 Nginx 라우팅 (Single Page Application 라우팅 처리 등)이 정의되어 있습니다.
