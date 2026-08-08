import os
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    app_name: str = "IntervAI"
    nvidia_api_key: str = os.getenv("NVIDIA_API_KEY", "")
    llm_model: str = os.getenv("NVIDIA_LLM_MODEL", "meta/llama-3.1-8b-instruct")
    embedding_model: str = os.getenv("NVIDIA_EMBEDDING_MODEL", "nvidia/nv-embedqa-e5-v5")

    class Config:
        env_file = ".env"


settings = Settings()
