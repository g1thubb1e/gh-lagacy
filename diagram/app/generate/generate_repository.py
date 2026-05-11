from __future__ import annotations

import json
import os
from typing import Any
from urllib.parse import quote

import boto3
from botocore.exceptions import ClientError
from app.generate.generate_dto import ArtifactVisibility


def _read_env(name: str) -> str | None:
    value = (os.getenv(name) or "").strip()
    return value or None


def _normalize_segment(value: str) -> str:
    return quote(value.strip().lower(), safe="")


def build_successful_diagram_state_payload(
    *,
    username: str,
    repo: str,
    commit_sha: str,
    explanation: str,
    graph: dict[str, Any],
    tech_stacks: list[str] | None,
    diagram: str,
    audit: dict[str, Any],
    stargazer_count: int | None,
    visibility: ArtifactVisibility,
    slim_audit: dict[str, Any],
) -> dict[str, Any]:
    updated_at = str(audit.get("updatedAt") or audit.get("createdAt") or "")
    return {
        "version": 1,
        "visibility": visibility,
        "username": username,
        "repo": repo,
        "commitSha": commit_sha,
        "stargazerCount": stargazer_count,
        "diagram": diagram,
        "explanation": explanation,
        "graph": graph,
        "techStacks": tech_stacks or [],
        "generatedAt": updated_at,
        "latestSessionSummary": slim_audit,
        "lastSuccessfulAt": updated_at,
    }


class _ArtifactLocator:
    def __init__(
        self,
        *,
        bucket: str | None,
    ) -> None:
        self.bucket = bucket

    def is_configured(self) -> bool:
        return bool(self.bucket)

    def resolve_visibility(
        self,
        *,
        visibility: ArtifactVisibility | None,
        github_pat: str | None,
    ) -> ArtifactVisibility:
        return "public"

    def resolve_location(
        self,
        *,
        username: str,
        repo: str,
        visibility: ArtifactVisibility,
        github_pat: str | None = None,
    ) -> tuple[str, str]:
        normalized_username = _normalize_segment(username)
        normalized_repo = _normalize_segment(repo)

        if not self.bucket:
            raise ValueError("Missing S3_ARTIFACT_BUCKET.")
        return (
            self.bucket,
            f"gh/{normalized_username}/{normalized_repo}.json",
        )


class _S3ArtifactStore:
    def __init__(
        self,
        *,
        bucket: str | None,
        access_key_id: str | None,
        secret_access_key: str | None,
        region: str | None,
        locator: _ArtifactLocator,
    ) -> None:
        self.bucket = bucket
        self.access_key_id = access_key_id
        self.secret_access_key = secret_access_key
        self.region = region
        self.locator = locator
        self._s3_client = None

    def is_configured(self) -> bool:
        return bool(
            self.bucket
            and self.access_key_id
            and self.secret_access_key
            and self.region
            and self.locator.is_configured()
        )

    def _get_client(self):
        if self._s3_client is not None:
            return self._s3_client
        if not self.is_configured():
            raise ValueError("Missing S3 configuration.")
        self._s3_client = boto3.client(
            "s3",
            aws_access_key_id=self.access_key_id,
            aws_secret_access_key=self.secret_access_key,
            region_name=self.region,
        )
        return self._s3_client

    def get_json_object(self, bucket: str, key: str) -> dict[str, Any] | None:
        try:
            response = self._get_client().get_object(Bucket=bucket, Key=key)
        except ClientError as exc:
            error_code = exc.response.get("Error", {}).get("Code")
            if error_code in {"NoSuchKey", "404", "NotFound"}:
                return None
            raise

        body = response["Body"].read()
        if not body:
            return None
        return json.loads(body.decode("utf-8"))

    def put_json_object(self, bucket: str, key: str, payload: dict[str, Any]) -> None:
        self._get_client().put_object(
            Bucket=bucket,
            Key=key,
            Body=json.dumps(payload).encode("utf-8"),
            ContentType="application/json",
        )

    def update_artifact_latest_session_summary(
        self,
        *,
        username: str,
        repo: str,
        visibility: ArtifactVisibility,
        latest_session_summary: dict[str, Any],
        github_pat: str | None = None,
    ) -> bool:
        bucket, artifact_key = self.locator.resolve_location(
            username=username,
            repo=repo,
            visibility=visibility,
            github_pat=github_pat,
        )
        artifact = self.get_json_object(bucket, artifact_key)
        if not artifact:
            return False

        artifact["latestSessionSummary"] = latest_session_summary
        self.put_json_object(bucket, artifact_key, artifact)
        return True

    def save_successful_diagram_state(
        self,
        *,
        username: str,
        repo: str,
        commit_sha: str,
        explanation: str,
        graph: dict[str, Any],
        tech_stacks: list[str] | None,
        diagram: str,
        audit: dict[str, Any],
        stargazer_count: int | None,
        visibility: ArtifactVisibility,
        github_pat: str | None = None,
        slim_audit: dict[str, Any],
    ) -> tuple[str, str]:
        bucket, artifact_key = self.locator.resolve_location(
            username=username,
            repo=repo,
            visibility=visibility,
            github_pat=github_pat,
        )
        payload = build_successful_diagram_state_payload(
            username=username,
            repo=repo,
            commit_sha=commit_sha,
            explanation=explanation,
            graph=graph,
            tech_stacks=tech_stacks,
            diagram=diagram,
            audit=audit,
            stargazer_count=stargazer_count,
            visibility=visibility,
            slim_audit=slim_audit,
        )
        self.put_json_object(bucket, artifact_key, payload)
        return bucket, artifact_key


class DiagramStateRepository:
    def __init__(self) -> None:
        locator = _ArtifactLocator(
            bucket=_read_env("S3_ARTIFACT_BUCKET"),
        )
        self.artifact_store = _S3ArtifactStore(
            bucket=_read_env("S3_ARTIFACT_BUCKET"),
            access_key_id=_read_env("AWS_ACCESS_KEY_ID"),
            secret_access_key=_read_env("AWS_SECRET_ACCESS_KEY"),
            region=_read_env("AWS_REGION"),
            locator=locator,
        )
        self.locator = locator

    def _slim_audit(self, audit: dict[str, Any]) -> dict[str, Any]:
        return {
            "sessionId": audit.get("sessionId"),
            "status": audit.get("status"),
            "stage": audit.get("stage"),
            "model": audit.get("model"),
            "estimatedCost": audit.get("estimatedCost"),
            "finalCost": audit.get("finalCost"),
            "graph": audit.get("graph"),
            "graphAttempts": audit.get("graphAttempts", []) if audit.get("status") == "failed" else [],
            "stageUsages": [],
            "validationError": audit.get("validationError"),
            "failureStage": audit.get("failureStage"),
            "compilerError": audit.get("compilerError"),
            "renderError": audit.get("renderError"),
            "timeline": [],
            "createdAt": audit.get("createdAt"),
            "updatedAt": audit.get("updatedAt"),
        }

    def artifact_storage_is_configured(self) -> bool:
        return self.artifact_store.is_configured()

    def is_configured(self) -> bool:
        return self.artifact_storage_is_configured()

    def persist_terminal_session_audit(
        self,
        *,
        username: str,
        repo: str,
        commit_sha: str | None = None,
        audit: dict[str, Any],
        visibility: ArtifactVisibility | None = None,
        github_pat: str | None = None,
    ) -> None:
        if audit.get("status") not in {"failed", "succeeded"}:
            return

        resolved_visibility = self.locator.resolve_visibility(
            visibility=visibility,
            github_pat=github_pat,
        )
        latest_session_summary = self._slim_audit(audit)

        if self.artifact_storage_is_configured():
            self.artifact_store.update_artifact_latest_session_summary(
                username=username,
                repo=repo,
                visibility=resolved_visibility,
                github_pat=github_pat,
                latest_session_summary=latest_session_summary,
            )

    def save_successful_diagram_state(
        self,
        *,
        username: str,
        repo: str,
        commit_sha: str,
        explanation: str,
        graph: dict[str, Any],
        diagram: str,
        audit: dict[str, Any],
        stargazer_count: int | None,
        tech_stacks: list[str] | None = None,
        visibility: ArtifactVisibility = "public",
        github_pat: str | None = None,
    ) -> tuple[str, str]:
        if not self.artifact_storage_is_configured():
            raise ValueError("Missing S3 configuration.")

        slim_audit = self._slim_audit(audit)
        return self.artifact_store.save_successful_diagram_state(
            username=username,
            repo=repo,
            commit_sha=commit_sha,
            explanation=explanation,
            graph=graph,
            tech_stacks=tech_stacks,
            diagram=diagram,
            audit=audit,
            stargazer_count=stargazer_count,
            visibility=visibility,
            github_pat=github_pat,
            slim_audit=slim_audit,
        )

    def build_successful_diagram_state_payload(
        self,
        *,
        username: str,
        repo: str,
        commit_sha: str,
        explanation: str,
        graph: dict[str, Any],
        diagram: str,
        audit: dict[str, Any],
        stargazer_count: int | None,
        tech_stacks: list[str] | None = None,
        visibility: ArtifactVisibility = "public",
    ) -> dict[str, Any]:
        return build_successful_diagram_state_payload(
            username=username,
            repo=repo,
            commit_sha=commit_sha,
            explanation=explanation,
            graph=graph,
            tech_stacks=tech_stacks,
            diagram=diagram,
            audit=audit,
            stargazer_count=stargazer_count,
            visibility=visibility,
            slim_audit=self._slim_audit(audit),
        )

