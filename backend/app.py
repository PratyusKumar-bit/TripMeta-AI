import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routes.trip_routes import router as trip_router
from routes.auth_routes import router as auth_router
from services.auth_service import init_db

app = FastAPI(
    title="TripMeta AI",
    description="AI-powered smart travel planner",
    version="1.0.0"
)

local_origins = [
    "http://127.0.0.1:5500",
    "http://localhost:5500",
    "http://127.0.0.1:5501",
    "http://localhost:5501",
]

frontend_urls = os.getenv("FRONTEND_URL", "")
deployed_origins = [
    url.strip().rstrip("/")
    for url in frontend_urls.split(",")
    if url.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=list(set(local_origins + deployed_origins)),
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def startup_event():
    init_db()

app.include_router(trip_router)
app.include_router(auth_router)

@app.get("/")
def home():
    return {
        "message": "Welcome to TripMeta AI",
        "status": "success"
    }

@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "TripMeta AI"
    }
