package com.ssafy.githubble.domain.ai.component;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.neo4j.driver.Driver;
import org.neo4j.driver.Session;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

/**
 * 애플리케이션 시작 시 Neo4j 데이터베이스에서 필요한 제약조건(constraints)과
 * 풀텍스트 인덱스(fulltext indexes)를 초기화하는 컴포넌트입니다.
 *
 * 동작 요약:
 * - Spring의 ApplicationRunner를 구현하여 애플리케이션 시작 후 자동으로 실행됩니다.
 * - Neo4j 드라이버(Driver)를 통해 세션(Session)을 열고 Cypher 구문을 실행합니다.
 * - Cypher 구문은 모두 "IF NOT EXISTS" 절을 사용하므로, 이미 존재하면 중복 생성하지 않습니다.
 *
 * 주요 책임:
 * - 도메인 엔티티(Architecture, Group, Node, EdgeText)에 대한 UNIQUE 제약조건을 생성
 * - Node/Group/EdgeText에 대한 풀텍스트 색인 생성 (검색 성능 향상 목적)
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class Neo4jIndexInitializer implements ApplicationRunner {

    // Neo4j 드라이버를 주입받음. 생성자 주입(@RequiredArgsConstructor)으로 초기화됩니다.
    private final Driver driver;

    /**
     * 애플리케이션 시작 시 실행되는 진입점입니다.
     * 세션을 열어 제약조건 및 풀텍스트 인덱스 생성 메서드를 호출합니다.
     */
    @Override
    public void run(ApplicationArguments args) {
        log.info("Initializing Neo4j constraints and fulltext indexes...");
        // try-with-resources를 사용해 Session을 열고 자동으로 자원을 해제합니다.
        try (Session session = driver.session()) {
            // 제약조건 생성
            createConstraints(session);
            // 풀텍스트 인덱스 생성
            createFulltextIndexes(session);
        }
        log.info("Neo4j initialization complete.");
    }

    /**
     * 각 도메인 노드에 대해 UNIQUE 제약조건을 생성합니다.
     *
     * 중요한 점:
     * - CREATE CONSTRAINT ... IF NOT EXISTS를 사용해 이미 존재하면 아무런 영향을 주지 않습니다.
     * - 제약조건은 노드의 특정 프로퍼티를 고유 식별자로 강제합니다.
     */
    private void createConstraints(Session session) {
        // Architecture 노드의 id 필드를 고유 제약조건으로 설정
        session.run("CREATE CONSTRAINT arch_id IF NOT EXISTS FOR (a:Architecture) REQUIRE a.id IS UNIQUE");

        // Group 노드의 compositeId 필드를 고유 제약조건으로 설정
        session.run("CREATE CONSTRAINT group_cid IF NOT EXISTS FOR (g:Group) REQUIRE g.compositeId IS UNIQUE");

        // Node 노드의 compositeId 필드를 고유 제약조건으로 설정
        session.run("CREATE CONSTRAINT node_cid IF NOT EXISTS FOR (n:Node) REQUIRE n.compositeId IS UNIQUE");

        // EdgeText 노드의 compositeId 필드를 고유 제약조건으로 설정
        session.run("CREATE CONSTRAINT edge_cid IF NOT EXISTS FOR (e:EdgeText) REQUIRE e.compositeId IS UNIQUE");
    }

    /**
     * 텍스트 기반 검색을 위해 풀텍스트 인덱스를 생성합니다.
     *
     * 설명:
     * - 각 CREATE FULLTEXT INDEX 구문은 IF NOT EXISTS를 포함해 중복 생성을 방지합니다.
     * - ON EACH 절로 지정한 프로퍼티들을 색인화하여 MATCH 또는 CALL db.index.fulltext.queryNodes 등의
     *   풀텍스트 검색 호출 시 성능을 향상시킵니다.
     */
    private void createFulltextIndexes(Session session) {
        // Node의 label, type, description 프로퍼티를 대상으로 하는 풀텍스트 인덱스
        session.run("""
            CREATE FULLTEXT INDEX nodeLabelFulltext IF NOT EXISTS
            FOR (n:Node) ON EACH [n.label, n.type, n.description]
            """);

        // Group의 label, description 프로퍼티를 대상으로 하는 풀텍스트 인덱스
        session.run("""
            CREATE FULLTEXT INDEX groupLabelFulltext IF NOT EXISTS
            FOR (g:Group) ON EACH [g.label, g.description]
            """);

        // EdgeText의 label, description 프로퍼티를 대상으로 하는 풀텍스트 인덱스
        session.run("""
            CREATE FULLTEXT INDEX edgeLabelFulltext IF NOT EXISTS
            FOR (e:EdgeText) ON EACH [e.label, e.description]
            """);
    }

}
