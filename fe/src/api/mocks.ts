import type { ApiResponse, GithubRepoParseData } from '../types/github';

export const MOCK_REPO_DATA: GithubRepoParseData = {
  owner: "facebook",
  repo: "react",
  fullName: "facebook/react",
  htmlUrl: "https://github.com/facebook/react",
  description: "The library for web and native user interfaces.",
  defaultBranch: "main",
  primaryLanguage: "JavaScript",
  stars: 238000,
  forks: 49000,
  openIssueCount: 1000,
  languages: {
    "JavaScript": 1000000,
    "TypeScript": 500000,
    "HTML": 100000,
    "CSS": 50000
  },
  treeTruncated: false,
  treeFiles: [
    {
      "path": "package.json",
      "type": "blob",
      "size": 1234,
      "extension": "json"
    },
    {
      "path": "packages",
      "type": "tree",
      "size": null,
      "extension": null
    },
    {
      "path": "src/React.js",
      "type": "blob",
      "size": 5678,
      "extension": "js"
    },
    {
      "path": "src/ReactDom.js",
      "type": "blob",
      "size": 9012,
      "extension": "js"
    }
  ],
  readme: {
    "path": "README.md",
    "content": "# React\n\nReact is a JavaScript library for building user interfaces.",
    "encoding": "base64"
  },
  configFiles: [
    {
      "path": "package.json",
      "category": "DEPENDENCY"
    },
    {
      "path": ".github/workflows/ci.yml",
      "category": "CI"
    },
    {
      "path": "tsconfig.json",
      "category": "CONFIG"
    }
  ],
  warnings: [],
  parsedAt: "2026-05-06T10:30:00"
};

export const MOCK_API_RESPONSE: ApiResponse<GithubRepoParseData> = {
  status: "SUCCESS",
  message: "요청이 성공했습니다.",
  data: MOCK_REPO_DATA
};

export const MOCK_LOGBOOK_SUMMARY = {
  status: "SUCCESS",
  message: "요청이 성공했습니다.",
  data: {
    owner: "yaongmeow",
    repo: "sse-test-for-fe",
    explanation: "1) 이 저장소는 Vite 기반의 React+TypeScript 단일 프런트엔드로, 백엔드의 GitHub 저장소 생성(또는 생성 관련 작업) 진행 상황을 SSE 스트림으로 받아 대시보드 형태로 시각화합니다.  \n2) 실행 시 `.env`의 `VITE_API_BASE_URL`을 통해 외부 백엔드(예: `http://localhost:8000`)와 통신 경계를 두며, 프런트엔드는 `POST /generate/stream`에 요청을 보내고 응답을 스트리밍으로 소비합니다.  \n3) 핵심 데이터 흐름은 `fetch()` → `ReadableStream` reader로 chunk 수신 → `src/utils/sse.ts`에서 chunk 버퍼링/프레이밍(`\\n\\n` 또는 `\\r\\n\\r\\n`) → SSE 이벤트/데이터 파싱 → UI 상태 업데이트 순서입니다.  \n4) `sse.ts`는 스트림 메시지를 이벤트 단위로 잘라내는 “전송 계층 어댑터” 역할을 하며, `src/utils/sse.test.ts`는 이 파싱 로직의 단위 검증 경계입니다.  \n5) UI 진입점은 `src/main.tsx`(React 부트스트랩)이고, 화면/상태 오케스트레이션은 `src/App.tsx`가 담당하며, 네트워크 요청 시작·중단(AbortController)과 수신 데이터 반영을 총괄합니다.  \n6) 수신 이벤트 중 `explanation_chunk`는 설명 영역에 누적 렌더링되고, `graph` 페이로드는 JSON 프리뷰로 표시되며, 최종적으로 `complete` 이벤트가 오면 `diagram`, `explanation`, `graph`를 “최종 결과”로 확정합니다.  \n7) `complete` 이벤트의 전체 페이로드는 Final Response 영역에 JSON으로 그대로 노출하고, 그 안의 `tech_stacks` 또는 `techStacks`는 별도 목록 UI로 분리해 표시합니다.  \n8) 다이어그램 렌더링은 `src/components/MermaidPreview.tsx`가 담당하며, `mermaid` 패키지로 `complete.diagram`에 해당하는 Mermaid 텍스트를 시각화하는 표현 계층 경계입니다.  \n9) 정적 자산/스타일은 `index.html`과 `src/styles.css`로 제공되며, 빌드/번들링 및 개발 서버는 Vite 설정(`vite.config.ts`, `tsconfig*.json`)에 의해 관리됩니다."
  }
};

export const MOCK_LOGBOOK_SEARCH = {
  status: "SUCCESS",
  message: "요청이 성공했습니다.",
  data: {
    owner: "YoungHoney",
    repo: "FInanceToy",
    ref: "main",
    query: "AuditLog.java",
    matches: [
      {
        "path": "Backend/src/main/java/com/financetoy/audit/AuditLog.java",
        "type": "blob",
        "size": 1308,
        "extension": "java",
        "sha": "b9e6fa51a5a4835944cd3e3f85f594ab07eea4d0"
      }
    ],
    singleMatchContent: {
      "owner": "YoungHoney",
      "repo": "FInanceToy",
      "ref": "main",
      "type": "file",
      "path": "Backend/src/main/java/com/financetoy/audit/AuditLog.java",
      "name": "AuditLog.java",
      "sha": "b9e6fa51a5a4835944cd3e3f85f594ab07eea4d0",
      "size": 1308,
      "encoding": "base64",
      "content": "package com.financetoy.audit;\n\nimport com.financetoy.common.BaseTimeEntity;\nimport jakarta.persistence.Column;\nimport jakarta.persistence.Entity;\nimport jakarta.persistence.GeneratedValue;\nimport jakarta.persistence.GenerationType;\nimport jakarta.persistence.Id;\nimport jakarta.persistence.Table;\n\n@Entity\n@Table(name = \"audit_log\")\npublic class AuditLog extends BaseTimeEntity {\n\n    @Id\n    @GeneratedValue(strategy = GenerationType.IDENTITY)\n    private Long id;\n\n    @Column(nullable = false, length = 100)\n    private String actionType;\n\n    @Column(nullable = false, length = 100)\n    private String domainType;\n\n    @Column(nullable = false, length = 100)\n    private String domainId;\n\n    @Column(nullable = false, length = 1000)\n    private String detail;\n\n    protected AuditLog() {\n    }\n\n    public AuditLog(String actionType, String domainType, String domainId, String detail) {\n        this.actionType = actionType;\n        this.domainType = domainType;\n        this.domainId = domainId;\n        this.detail = detail;\n    }\n\n    public String getActionType() {\n        return actionType;\n    }\n\n    public String getDomainType() {\n        return domainType;\n    }\n\n    public String getDomainId() {\n        return domainId;\n    }\n\n    public String getDetail() {\n        return detail;\n    }\n}\n",
      "contentAvailable": true,
      "binary": false,
      "unavailableReason": null,
      "htmlUrl": "https://github.com/YoungHoney/FInanceToy/blob/main/Backend/src/main/java/com/financetoy/audit/AuditLog.java",
      "cached": true
    }
  }
};

export const MOCK_LOGBOOK_CONTENT = {
  status: "SUCCESS",
  message: "요청이 성공했습니다.",
  data: {
    "owner": "ashleydavis",
    "repo": "nodejs-microservices-example",
    "ref": "main",
    "type": "file",
    "path": "worker/Dockerfile-dev",
    "name": "Dockerfile-dev",
    "sha": "5fcba235ec5b4fe9334ae6eb1899e8c7c7372c32",
    "size": 170,
    "encoding": "base64",
    "content": "FROM node:18-alpine\n\nWORKDIR /usr/src/app\nCOPY package*.json ./\nCOPY nodemon.json ./\n\nCMD npm config set cache-min 9999999 \\\n    && npm install \\\n    && npm run start:dev",
    "contentAvailable": true,
    "binary": false,
    "unavailableReason": null,
    "htmlUrl": "https://github.com/ashleydavis/nodejs-microservices-example/blob/main/worker/Dockerfile-dev",
    "cached": false
  }
};

