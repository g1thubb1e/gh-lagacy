# BE DB 덤프 파일 적용 가이드

이 문서는 `exec` 폴더에 있는 PostgreSQL 덤프 파일(`backup.dump`)을 Docker Compose로 실행한 DB 컨테이너에 복원하는 방법을 정리한 가이드입니다.

처음 진행하는 사람도 따라 할 수 있도록, 작업 위치와 확인 명령까지 함께 적습니다.

## 1. 전제 조건

아래 항목이 준비되어 있어야 합니다.

| 항목 | 내용 |
| --- | --- |
| 프로젝트 루트 | `C:\Users\SSAFY\Desktop\A305` |
| DB Compose 실행 경로 | `C:\Users\SSAFY\Desktop\A305\be` |
| 덤프 파일 | `exec/backup.dump` |
| Docker Compose 파일 | `be/db-docker-compose.yml` |
| PostgreSQL 컨테이너 이름 | `my-pgvector` |
| PostgreSQL 사용자 | `postgres` |
| PostgreSQL 비밀번호 | `password` |
| 복원할 DB 이름 | `mydb_restore` |

## 2. DB 컨테이너 실행

먼저 `be` 폴더로 이동합니다. DB 컨테이너는 `be/db-docker-compose.yml`로 실행합니다.

```powershell
cd C:\Users\SSAFY\Desktop\A305\be
```

Docker Compose로 PostgreSQL/pgvector와 Neo4j 컨테이너를 실행합니다.

```powershell
docker compose -f db-docker-compose.yml up -d
```

컨테이너가 정상 실행 중인지 확인합니다.

```powershell
docker ps
```

목록에 `my-pgvector`, `my-neo4j`가 보이면 정상입니다.

## 3. 덤프 적용 순서

아래 명령어는 프로젝트 루트(`C:\Users\SSAFY\Desktop\A305`)에서 실행하는 것을 기준으로 합니다. 그래야 `exec/backup.dump` 경로를 그대로 사용할 수 있습니다.

```powershell
cd C:\Users\SSAFY\Desktop\A305
```

### 1. 복원용 DB 생성

`my-pgvector` 컨테이너 안에 `mydb_restore` 데이터베이스를 생성합니다.

```powershell
docker exec my-pgvector createdb -U postgres mydb_restore
```

### 2. 덤프 파일을 컨테이너로 복사

로컬의 `exec/backup.dump` 파일을 PostgreSQL 컨테이너 내부 `/backup.dump` 경로로 복사합니다.

```powershell
docker cp .\exec\backup.dump my-pgvector:/backup.dump
```

### 3. 덤프 파일 복원

컨테이너 내부에 복사한 `/backup.dump` 파일을 `mydb_restore` DB에 복원합니다.

```powershell
docker exec -e PASSWORD=password my-pgvector pg_restore -U postgres -d mydb_restore /backup.dump
```

복원 중 별도 에러 메시지 없이 명령어가 종료되면 정상적으로 완료된 것입니다.

## 4. 복원 결과 확인

생성된 DB 목록을 확인합니다.

```powershell
docker exec my-pgvector psql -U postgres -l
```

목록에 `mydb_restore`가 있으면 DB 생성이 완료된 상태입니다.

복원된 테이블 목록을 확인합니다.

```powershell
docker exec my-pgvector psql -U postgres -d mydb_restore -c "\dt"
```

테이블 목록이 출력되면 덤프 복원이 정상적으로 적용된 것입니다.

## 5. BE 서버에서 복원 DB를 사용하려면

BE 서버가 복원한 DB를 바라보게 하려면 `be/.env`의 PostgreSQL 연결 URL이 `mydb_restore`를 가리켜야 합니다.

예시:

```env
PGVECTOR_URL=jdbc:postgresql://localhost:5432/mydb_restore
PGVECTOR_USER=postgres
PGVECTOR_PASSWORD=password
```

`.env`를 수정한 뒤 BE 서버를 다시 실행합니다.

## 6. 자주 발생하는 문제

### `database "mydb_restore" already exists`

이미 같은 이름의 DB가 존재하는 상태입니다.

기존 DB를 유지하려면 다른 이름으로 새 DB를 만들고 복원합니다.

```powershell
docker exec my-pgvector createdb -U postgres mydb_restore_2
docker exec -e PASSWORD=password my-pgvector pg_restore -U postgres -d mydb_restore_2 /backup.dump
```

기존 `mydb_restore`를 지우고 다시 만들 수도 있지만, 기존 데이터가 삭제되므로 주의해야 합니다.

```powershell
docker exec my-pgvector dropdb -U postgres mydb_restore
docker exec my-pgvector createdb -U postgres mydb_restore
docker exec -e PASSWORD=password my-pgvector pg_restore -U postgres -d mydb_restore /backup.dump
```

### `No such container: my-pgvector`

DB 컨테이너가 실행되지 않은 상태입니다. 먼저 Docker Compose를 실행합니다.

```powershell
docker compose -f db-docker-compose.yml up -d
```

### `backup.dump` 파일을 찾을 수 없음

현재 위치가 프로젝트 루트인지 확인합니다.

```powershell
pwd
```

현재 위치가 `C:\Users\SSAFY\Desktop\A305`가 아니라면 이동 후 다시 실행합니다.

```powershell
cd C:\Users\SSAFY\Desktop\A305
```

그리고 덤프 파일이 있는지 확인합니다.

```powershell
Test-Path .\exec\backup.dump
```

### 비밀번호 인증 오류가 나는 경우

환경에 따라 PostgreSQL password 환경 변수명이 필요할 수 있습니다. 이 경우 아래처럼 `PASSWORD` 대신 `PGPASSWORD`를 사용합니다.

```powershell
docker exec -e PGPASSWORD=password my-pgvector pg_restore -U postgres -d mydb_restore /backup.dump
```

## 7. 전체 명령어 요약

처음부터 한 번에 실행할 때는 아래 순서대로 입력합니다.

```powershell
cd C:\Users\SSAFY\Desktop\A305\be

docker compose -f db-docker-compose.yml up -d

cd C:\Users\SSAFY\Desktop\A305

docker exec my-pgvector createdb -U postgres mydb_restore
docker cp .\exec\backup.dump my-pgvector:/backup.dump
docker exec -e PASSWORD=password my-pgvector pg_restore -U postgres -d mydb_restore /backup.dump

docker exec my-pgvector psql -U postgres -l
docker exec my-pgvector psql -U postgres -d mydb_restore -c "\dt"
```
