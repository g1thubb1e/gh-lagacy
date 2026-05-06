-- =====================================================================
-- GraphRAG pgvector schema (Phase 6)
-- - PostgreSQL 18 + pgvector 0.8.2
-- - 애플리케이션: ddl-auto=none + spring.sql.init.mode=always
--                + spring.jpa.defer-datasource-initialization=true
-- - 인덱스/컬럼의 단일 정답 소스. EmbeddingEntity 는 @Index 미선언.
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS graphrag_embeddings (
    id             uuid          PRIMARY KEY,
    arch_id        varchar(255)  NOT NULL,
    kind           varchar(32)   NOT NULL,
    ref_id         varchar(512)  NOT NULL,
    label          varchar(512),
    content        text          NOT NULL,

    -- node 전용
    node_id        varchar(512),
    node_type      varchar(128),
    description    text,
    path           text,

    -- edge 전용
    from_node_id   varchar(512),
    to_node_id     varchar(512),

    -- vector 및 메타데이터
    embedding      vector(3072)  NOT NULL,
    created_at     timestamptz   NOT NULL DEFAULT now()
);

-- arch_id + kind: 검색·삭제 경로 모두의 첫 필터.
CREATE INDEX IF NOT EXISTS idx_embedding_arch_kind
    ON graphrag_embeddings (arch_id, kind);

-- ref_id: 디버그·하이드레이션 역방향 조회.
CREATE INDEX IF NOT EXISTS idx_embedding_ref_id
    ON graphrag_embeddings (ref_id);

-- 참고: vector 컬럼의 HNSW/IVFFlat 은 vector(2000) 상한 때문에 3072차원에서
-- 직접 생성 불가. 초기에는 arch_id 필터로 후보를 축소 후 플랫 스캔(<=>) 으로 Top-K.
-- 향후 halfvec(3072) + HNSW 전환은 별도 Phase.

-- =====================================================================
-- QA 피드백 테이블
-- =====================================================================

-- A/B 비교 피드백: queryQaAnswer 응답에서 더 나은 답변(A 또는 B) 선택
CREATE TABLE IF NOT EXISTS query_compare_feedback (
    id              uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
    question        text          NOT NULL,
    arch_id         varchar(255)  NOT NULL,
    selected_answer varchar(1)    NOT NULL CHECK (selected_answer IN ('A', 'B')),
    answer_a        text          NOT NULL,
    answer_b        text          NOT NULL,
    created_at      timestamptz   NOT NULL DEFAULT now()
);

-- 단일 응답 평가 피드백: 10점 만점 점수 + 자연어 코멘트
CREATE TABLE IF NOT EXISTS query_rating_feedback (
    id           uuid         PRIMARY KEY DEFAULT gen_random_uuid(),
    question     text         NOT NULL,
    arch_id      varchar(255) NOT NULL,
    score        smallint     NOT NULL CHECK (score BETWEEN 1 AND 10),
    answer       text         NOT NULL,
    comment      text,
    type         varchar(32)  NOT NULL,
    questioner   varchar(255) NOT NULL,
    response_time double precision,
    created_at   timestamptz  NOT NULL DEFAULT now()
);