from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    app_name: str = "Vibelytics API"
    api_prefix: str = "/api/v1"
    cors_origins: list[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "https://vibelytics-six.vercel.app",
    ]
    cors_origin_regex: str = r"https://.*\.vercel\.app"
    http_timeout_seconds: float = 10.0

    model_config = {"env_prefix": "VIBELYTICS_"}


settings = Settings()
