import json
import os
from typing import List, Optional, Union

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env", env_file_encoding="utf-8", case_sensitive=False, extra="ignore"
    )

    PROJECT_NAME: str = "CloudDesk"
    APP_ENV: str = "development"
    DEBUG: bool = True
    API_V1_STR: str = "/api/v1"
    SEED_ON_STARTUP: bool = True

    # Security & JWT
    SECRET_KEY: str = "clouddesk_super_secret_development_jwt_key_change_in_prod"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours

    # Optional single frontend origin (e.g. injected by PaaS like Render/Vercel)
    FRONTEND_URL: Optional[str] = None
    BACKEND_CORS_ORIGIN_REGEX: Optional[str] = None

    # CORS
    BACKEND_CORS_ORIGINS: Union[List[str], str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:80",
        "http://localhost",
    ]

    @field_validator("BACKEND_CORS_ORIGINS", mode="before")
    @classmethod
    def assemble_cors_origins(cls, v: Union[str, List[str]]) -> List[str]:
        if isinstance(v, list):
            return [str(i).strip().rstrip("/") for i in v if str(i).strip()]
        if isinstance(v, str):
            raw = v.strip()
            if not raw:
                return []
            if raw == "*":
                return ["*"]
            if raw.startswith("["):
                try:
                    parsed = json.loads(raw)
                    if isinstance(parsed, list):
                        return [str(i).strip().rstrip("/") for i in parsed if str(i).strip()]
                except Exception:
                    pass
            return [i.strip().rstrip("/") for i in raw.split(",") if i.strip()]
        return []

    def get_cors_origins(self) -> List[str]:
        origins = list(self.BACKEND_CORS_ORIGINS) if isinstance(self.BACKEND_CORS_ORIGINS, list) else []
        if self.FRONTEND_URL:
            url = self.FRONTEND_URL.strip().rstrip("/")
            if url and not url.startswith(("http://", "https://")):
                url = f"https://{url}"
            if url and url not in origins and "*" not in origins:
                origins.append(url)
        return origins

    # Database
    DATABASE_URL: str = "sqlite:///./clouddesk.db"

    @field_validator("DATABASE_URL", mode="before")
    @classmethod
    def validate_database_url(cls, v: str) -> str:
        if not v:
            return "sqlite:///./clouddesk.db"
        v = v.strip()
        if v.startswith("postgres://"):
            return v.replace("postgres://", "postgresql://", 1)
        if v.startswith("postgresql+psycopg://"):
            return v.replace("postgresql+psycopg://", "postgresql://", 1)
        if v.startswith("postgres+psycopg://"):
            return v.replace("postgres+psycopg://", "postgresql://", 1)
        return v

    # Storage
    STORAGE_BACKEND: str = "local"  # "local" | "s3"
    UPLOAD_DIR: str = os.path.abspath(
        os.path.join(os.path.dirname(__file__), "..", "..", "uploads")
    )
    MAX_UPLOAD_SIZE_BYTES: int = 10 * 1024 * 1024  # 10 MB

    # Seed Admin User
    FIRST_SUPERUSER_EMAIL: str = "admin@clouddesk.dev"
    FIRST_SUPERUSER_PASSWORD: str = "AdminPass123!"
    FIRST_SUPERUSER_NAME: str = "System Administrator"


settings = Settings()
