from pathlib import Path

from pydantic import AliasChoices, Field, ValidationError, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

ENV_FILE = Path(__file__).resolve().parent.parent / ".env"


class Settings(BaseSettings):
    """`backend/.env` 또는 환경 변수에서 읽어오는 앱 설정."""

    model_config = SettingsConfigDict(
        env_file=ENV_FILE,
        env_file_encoding="utf-8",
        extra="ignore",
    )

    database_url: str = Field(
        validation_alias=AliasChoices("DATABASE_URL", "SUPABASE_DB_URL"),
    )
    supabase_url: str | None = None
    supabase_service_role_key: str | None = None

    @field_validator("database_url")
    @classmethod
    def normalize_database_url(cls, value: str) -> str:
        """Supabase가 제공하는 `postgres://` URI를 psycopg2 드라이버 형식으로 맞춘다."""
        url = value.strip()
        if url.startswith("postgres://"):
            url = "postgresql://" + url[len("postgres://") :]
        if url.startswith("postgresql://") and "+psycopg2" not in url:
            url = "postgresql+psycopg2://" + url[len("postgresql://") :]
        return url

    @property
    def supabase_enabled(self) -> bool:
        """Supabase Auth 관리자 API를 호출할 수 있는 설정이 갖춰졌는지 여부."""
        return bool(self.supabase_url and self.supabase_service_role_key)


try:
    settings = Settings()
except ValidationError as exc:
    raise RuntimeError(
        "Missing DATABASE_URL. Copy backend/.env.example to backend/.env "
        "and fill in the Supabase PostgreSQL connection string."
    ) from exc
