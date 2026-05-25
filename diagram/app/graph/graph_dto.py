from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field

MAX_GRAPH_GROUPS = 10
MAX_GRAPH_NODES = 34
MAX_GRAPH_EDGES = 48
MAX_TECH_STACKS = 24

TechStack = Literal[
    "Java",
    "Kotlin",
    "Python",
    "JavaScript",
    "TypeScript",
    "Go",
    "Rust",
    "Spring Boot",
    "Spring MVC",
    "Spring WebFlux",
    "Spring Security",
    "JPA",
    "Hibernate",
    "MyBatis",
    "NestJS",
    "Express",
    "Fastify",
    "Django",
    "Flask",
    "FastAPI",
    "Node.js",
    "React",
    "Next.js",
    "Vue.js",
    "Nuxt.js",
    "Angular",
    "Svelte",
    "Redux",
    "Recoil",
    "Zustand",
    "HTML5",
    "CSS3",
    "SCSS",
    "Tailwind CSS",
    "Styled-components",
    "Webpack",
    "Vite",
    "REST API",
    "GraphQL",
    "gRPC",
    "JWT",
    "OAuth 2.0",
    "MySQL",
    "PostgreSQL",
    "MongoDB",
    "Redis",
    "Elasticsearch",
    "Apache Kafka",
    "RabbitMQ",
    "Docker",
    "Docker Compose",
    "Kubernetes",
    "Nginx",
    "AWS EC2",
    "AWS S3",
    "AWS RDS",
    "Terraform",
    "Jenkins",
    "GitHub Actions",
    "Prometheus",
    "Grafana",
    "Loki",
    "JUnit",
    "Mockito",
    "Testcontainers",
    "Cypress",
    "Playwright",
    "ESLint",
    "Prettier",
    "Pandas",
    "NumPy",
    "Scikit-learn",
    "TensorFlow",
    "PyTorch",
    "Hugging Face Transformers",
    "LangChain",
    "Airflow",
    "MLflow",
    "WebSocket",
    "SSE",
    "Microservices",
    "Monolith",
    "SAGA Pattern",
    "CQRS",
]


class DiagramGraphGroup(BaseModel):
    id: str = Field(pattern=r"^[a-z][a-z0-9_]*$")
    label: str = Field(min_length=1, max_length=72)
    description: str | None = Field(max_length=240)


class DiagramGraphNode(BaseModel):
    id: str = Field(pattern=r"^[a-z][a-z0-9_]*$")
    label: str = Field(min_length=1, max_length=72)
    type: str = Field(min_length=1, max_length=72)
    description: str | None = Field(max_length=240)
    groupId: str | None = Field(pattern=r"^[a-z][a-z0-9_]*$")
    path: str | None = Field(min_length=1, max_length=512)
    representativeFiles: list[str] | None = None
    shape: Literal["box", "database", "queue", "document", "circle", "hexagon"] | None


class DiagramGraphEdge(BaseModel):
    from_: str = Field(alias="from", pattern=r"^[a-z][a-z0-9_]*$")
    to: str = Field(pattern=r"^[a-z][a-z0-9_]*$")
    label: str | None = Field(min_length=1, max_length=72)
    description: str | None = Field(max_length=240)
    style: Literal["solid", "dashed"] | None

    model_config = {"populate_by_name": True}


class DiagramGraph(BaseModel):
    groups: list[DiagramGraphGroup] = Field(max_length=MAX_GRAPH_GROUPS)
    nodes: list[DiagramGraphNode] = Field(min_length=1, max_length=MAX_GRAPH_NODES)
    edges: list[DiagramGraphEdge] = Field(max_length=MAX_GRAPH_EDGES)
    techStacks: list[TechStack] = Field(default_factory=list, max_length=MAX_TECH_STACKS)


class GraphValidationIssue(BaseModel):
    path: str
    message: str
