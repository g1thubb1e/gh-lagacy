### 개발 사항
- 작업을 시작하기 전에 반드시 be/docs/adr위치의 README.md 와 be/docs/conventions위치의 README.md를 확인하라.
- 각 작업은 가능한 변경된 파일 수가 10개를 넘기지 않도록 일정 단위로 나누어 중간에 커밋하라
- 작업을 마친 후 be/docs/convention/COMMIT-CONVENTION.md를 확인하여 커밋하라

### 백엔드 문서 디렉토리

be/AGENTS.md 
be/CLAUDE.md  // AGENTS.md와 같은 내용

be/docs/project.md - 프로젝트 개요 및 구현기능 문서
be/docs/adrs/README.md - ADR목록 요약, 각 문서가 무엇을 다루는지
be/docs/adrs/README.md - CONVENTION목록 요약, 각 문서가 무엇을 다루는지

be/.local - 개인별 문서, 메모, 기록들

### 금지 사항
기능 구현, 개발 작업을 마치고, 별도의 사용자 요청이 없는 한 코드를 실행하지 말라