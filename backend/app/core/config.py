from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "Bot Threads API"
    app_env: str = "development"
    frontend_origin: str = "http://localhost:5173"
    backend_base_url: str = "http://localhost:8000"
    database_url: str = "mysql+pymysql://root:password@127.0.0.1:3306/bot_threads"
    threads_app_id: str = ""
    threads_app_secret: str = ""
    threads_redirect_uri: str = "https://gong-sanction-squeezing.ngrok-free.dev/api/auth/threads/callback"
    # AI keys — read from .env, never hardcoded
    openai_api_key: str = ""
    gemini_api_key: str = ""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()


settings = Settings()
