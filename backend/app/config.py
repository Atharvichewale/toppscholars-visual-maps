from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Read from environment variables or a .env file. See .env.example."""

    model_config = SettingsConfigDict(env_file=(".env", "../.env"), extra="ignore")

    database_url: str = "sqlite:///./maps.db"
    teacher_key: str = ""
    llm_url: str = "https://api.sarvam.ai/v1/chat/completions"
    llm_model: str = "sarvam-105b"
    llm_api_key: str = ""
    llm_max_tokens: int = 8000
    llm_timeout_seconds: float = 120
    static_dir: str = "../frontend/dist"


settings = Settings()
