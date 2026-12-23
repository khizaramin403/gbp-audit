from functools import lru_cache

from pydantic import Field, SecretStr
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

@lru_cache
def get_settings() -> Settings:
    return Settings()