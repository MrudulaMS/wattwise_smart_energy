from functools import lru_cache
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    ENVIRONMENT: Literal["development", "production", "test"] = "development"
    DATABASE_URL: str = "sqlite:///./wattwise_local.db"

    SUPABASE_URL: str = ""
    SUPABASE_JWT_SECRET: str = ""
    SUPABASE_JWKS_URL: str = ""

    # Strictly for local offline development/demo when Supabase is not configured yet.
    # Automatically disallowed whenever ENVIRONMENT == "production".
    ENABLE_LOCAL_DEV_AUTH: bool = True
    LOCAL_JWT_SECRET: str = "wattwise-local-dev-secret-change-me"

    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173,http://localhost:5174,http://127.0.0.1:5174"

    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT == "production"

    @property
    def supabase_configured(self) -> bool:
        return bool(self.SUPABASE_URL.strip() or self.SUPABASE_JWT_SECRET.strip())

    @property
    def auth_mode(self) -> Literal["supabase", "local_dev", "unconfigured"]:
        if self.supabase_configured:
            return "supabase"
        if not self.is_production and self.ENABLE_LOCAL_DEV_AUTH:
            return "local_dev"
        return "unconfigured"

    @property
    def cors_origin_list(self) -> list[str]:
        origins = [
            origin.strip().rstrip("/")
            for origin in self.CORS_ORIGINS.split(",")
            if origin.strip()
        ]
        if self.is_production:
            return [
                origin
                for origin in origins
                if "localhost" not in origin and "127.0.0.1" not in origin
            ]
        return origins

    @property
    def resolved_jwks_url(self) -> str:
        if self.SUPABASE_JWKS_URL.strip():
            return self.SUPABASE_JWKS_URL.strip()
        if self.SUPABASE_URL.strip():
            base = self.SUPABASE_URL.strip().rstrip("/")
            return f"{base}/auth/v1/.well-known/jwks.json"
        return ""


@lru_cache
def get_settings() -> Settings:
    return Settings()
