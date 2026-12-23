"""Settings come from environment variables, and from api/.env in local development."""

from urllib.parse import urlsplit

from pydantic import Field, SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

from app.workers_ai import CLOUDFLARE_API

LOOPBACK = {"127.0.0.1", "localhost", "::1"}


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: SecretStr  # postgresql://user:password@host:5432/database
    supabase_url: str  # https://<project>.supabase.co
    jwt_audience: str = "authenticated"
    db_pool_size: int = Field(default=5, ge=1, le=50)
    db_timeout_seconds: float = Field(default=5.0, gt=0, le=60)
    # Cloudflare Workers AI makes the embeddings. Required unless a test
    # passes its own embedder.
    cloudflare_account_id: str = ""
    cloudflare_api_token: SecretStr = SecretStr("")
    # Only the end-to-end tests change this, to a local fake of Workers AI.
    cloudflare_api_base: str = CLOUDFLARE_API
    max_upload_bytes: int = Field(default=10_000_000, ge=1, le=50_000_000)
    workspace_bytes: int = Field(default=50_000_000, ge=1)  # per workspace
    # Per user. Each question costs about 130 of the 10,000 free Neurons a day.
    questions_per_hour: int = Field(default=30, ge=1)
    uploads_per_hour: int = Field(default=20, ge=1)
    workspaces_per_hour: int = Field(default=10, ge=1)
    # Everyone together: the readiness check is public and uses the database pool.
    readyz_per_minute: int = Field(default=30, ge=1)
    # JSON bodies are small; uploads have their own limit, checked as they stream.
    max_json_bytes: int = Field(default=64_000, ge=1)
    # Interactive docs at /docs and /openapi.json. Off unless asked for.
    api_docs: bool = False

    @field_validator("cloudflare_api_base")
    @classmethod
    def cloudflare_or_this_machine(cls, value: str) -> str:
        # Requests to this address carry the API token and document text.
        url = value.rstrip("/")
        parts = urlsplit(url)
        local = parts.scheme in ("http", "https") and parts.hostname in LOOPBACK
        if url != CLOUDFLARE_API and not local:
            raise ValueError("must be Cloudflare's API or an address on this machine")
        return url

    @property
    def jwt_issuer(self) -> str:
        return f"{self.supabase_url.rstrip('/')}/auth/v1"

    @property
    def jwks_url(self) -> str:
        return f"{self.jwt_issuer}/.well-known/jwks.json"
