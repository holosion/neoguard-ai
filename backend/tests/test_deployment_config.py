import pytest
from pydantic import ValidationError

from app.core.config import Settings
from app.core.local_services import FRONTEND_DIR


def test_app_env_enables_production_validation(monkeypatch):
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("CORS_ORIGINS", "http://localhost:5173")
    with pytest.raises(ValidationError, match="Production CORS_ORIGINS"):
        Settings(_env_file=None)
    monkeypatch.setenv("CORS_ORIGINS", "https://neoguard-ai.vercel.app")
    assert Settings(_env_file=None).environment == "production"


def test_local_frontend_dir_resolves_on_case_sensitive_filesystems():
    assert FRONTEND_DIR.is_dir()
    assert (FRONTEND_DIR / "package.json").is_file()
    assert "http://127.0.0.1:5173" in Settings(_env_file=None).cors_origins
