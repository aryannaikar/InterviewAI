from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import router


app = FastAPI(
    title="IntervAI",
    description=(
        "Adaptive AI-Powered Multimodal "
        "Interview Assessment System"
    ),
    version="0.2.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(router)


@app.get("/")
async def root():

    return {
        "application": "IntervAI",
        "status": "running",
        "version": "0.2.0",
    }