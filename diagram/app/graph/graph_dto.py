from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field

MAX_GRAPH_GROUPS = 10
MAX_GRAPH_NODES = 34
MAX_GRAPH_EDGES = 48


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


class GraphValidationIssue(BaseModel):
    path: str
    message: str
