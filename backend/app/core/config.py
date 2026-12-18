from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")
    database_url: str = "sqlite:///./smart_opd.db"
    secret_key: str = "dev-only-change-me-in-env"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 480
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    storage_dir: str = "./storage"
    max_upload_mb: int = 10
    ai_engine: str = "auto"   # auto | tesseract | trocr | none
    ai_model_id: str = "microsoft/trocr-base-handwritten"
    demo_seed: bool = True

    @property
    def cors_list(self): return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

@lru_cache
def get_settings(): return Settings()
settings = get_settings()
