from functools import lru_cache

from pydantic import Field, SecretStr, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # Reads values that start with "LLM_" from the .env file
    model_config = SettingsConfigDict(env_file=".env", env_prefix="LLM_", extra="ignore")

    api_key: SecretStr                       # required: the app will not start without it
    base_url: str = "https://api.groq.com/openai/v1"
    model: str = "openai/gpt-oss-120b"
    max_tokens: int = Field(default=1500, ge=1, le=8000)
    temperature: float = Field(default=0.2, ge=0, le=1)
    timeout: float = 30
    max_retries: int = Field(default=2, ge=0, le=5)
    system_prompt: str = (
        "You are a Google Business Profile consultant for local service businesses. "
        "Use only the audit data you are given. Never invent facts and never promise rankings. "
        "Write in simple English."
    )
    max_tokens: int = Field(default=3000, ge=1, le=8000)


class SiteSettings(BaseSettings):
    # Everything about running the site itself. No prefix: DATABASE_URL and VERCEL are standard names
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # Comma-separated website addresses that may call this API
    allowed_origins: str = "http://localhost:5173,http://localhost:3000"
    guest_daily_limit: int = Field(default=2, ge=0)      # audits per day without an account
    user_daily_limit: int = Field(default=10, ge=0)      # audits per day for a signed-in user
    site_daily_limit: int = Field(default=100, ge=0)     # audits per day for all visitors together
    database_url: SecretStr | None = None
    ip_hash_secret: SecretStr = SecretStr("local-development-only")
    clerk_publishable_key: str = ""                      # empty means no login
    vercel: bool = False                                 # Vercel sets VERCEL=1 by itself

    @property
    def origins(self) -> list[str]:
        return [o.strip().rstrip("/") for o in self.allowed_origins.split(",") if o.strip()]

    @field_validator("clerk_publishable_key")
    @classmethod
    def _strip(cls, value: str) -> str:
        return value.strip()

    @model_validator(mode="after")
    def _require_live_settings(self) -> "SiteSettings":
        # Stop with a clear message instead of going live with limits that do not work
        if self.vercel:
            missing = [n for n in ("database_url", "ip_hash_secret") if n not in self.model_fields_set or not getattr(self, n)]
            if missing:
                raise ValueError(f"Set these environment variables on Vercel: {', '.join(missing).upper()}")
        return self


@lru_cache
def get_site_settings() -> SiteSettings:
    return SiteSettings()


@lru_cache
def get_settings() -> Settings:
    return Settings()
