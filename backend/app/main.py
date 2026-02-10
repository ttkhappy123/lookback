from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import auth, voice, entries, rollups


app = FastAPI(
    title="Lookback API",
    description="Day summarizer API for voice-based daily entries",
    version="1.0.0"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth.router)
app.include_router(voice.router)
app.include_router(entries.router)
app.include_router(rollups.router)


@app.get("/health")
async def health_check():
    return {"status": "healthy"}
