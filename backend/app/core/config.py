from pydantic_settings import BaseSettings
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent.parent

class Settings(BaseSettings):
    APP_NAME: str = "Municipalidad Yau — Sistema ML"
    SECRET_KEY: str = "municipalidad-yau-super-secret-key-2024-ml"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 480

    DATABASE_URL: str = f"sqlite:///{BASE_DIR}/municipalidad.db"
    UPLOAD_DIR: Path = BASE_DIR / "uploads"

    class Config:
        env_file = ".env"

settings = Settings()
