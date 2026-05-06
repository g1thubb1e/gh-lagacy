from pathlib import Path


DOMAIN_FILES = {
    "ai": {"ai_config.py", "ai_dto.py", "ai_service.py"},
    "generate": {
        "generate_controller.py",
        "generate_dto.py",
        "generate_gateway.py",
        "generate_quota_service.py",
        "generate_repository.py",
        "generate_service.py",
    },
    "graph": {"graph_dto.py", "graph_service.py"},
    "mermaid": {"mermaid_dto.py", "mermaid_service.py"},
    "pricing": {"pricing_dto.py", "pricing_estimator.py", "pricing_service.py"},
}


def test_domain_files_follow_domain_role_naming():
    app_root = Path(__file__).resolve().parents[1] / "app"

    for domain, expected_files in DOMAIN_FILES.items():
        domain_root = app_root / domain
        assert domain_root.is_dir()

        python_files = {
            path.name
            for path in domain_root.glob("*.py")
            if path.name != "__init__.py"
        }
        assert expected_files <= python_files
        assert all(
            path.name.startswith(f"{domain}_")
            for path in domain_root.glob("*.py")
            if path.name != "__init__.py"
        )


def test_legacy_service_and_router_packages_are_removed():
    app_root = Path(__file__).resolve().parents[1] / "app"

    assert not (app_root / "services").exists()
    assert not (app_root / "routers").exists()
