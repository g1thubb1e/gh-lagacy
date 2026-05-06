from __future__ import annotations

from dataclasses import dataclass
from typing import Literal

from pydantic import BaseModel, Field

ArtifactVisibility = Literal["public", "private"]


class GenerateRequest(BaseModel):
    username: str = Field(min_length=1)
    repo: str = Field(min_length=1)
    api_key: str | None = Field(default=None, min_length=1)
    github_pat: str | None = Field(default=None, min_length=1)


@dataclass(frozen=True)
class GithubData:
    default_branch: str
    file_tree: str
    readme: str
    is_private: bool
    stargazer_count: int | None


@dataclass(frozen=True)
class ComplimentaryQuotaReservation:
    quota_bucket: str
    quota_date_utc: str
    quota_reset_at: str
