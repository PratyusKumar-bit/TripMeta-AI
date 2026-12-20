
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routes.trip_routes import router as trip_router
from routes.auth_routes import router as auth_router
from services.auth_service import init_db


# ==========================================
# APP CONFIGURATION
# ==========================================

app = FastAPI(
    title="TripMeta AI",
    description="AI-powered smart travel planner",
    version="1.0.0"
)


# ==========================================
# CORS CONFIGURATION
# ==========================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5500",
        "http://localhost:5500",
        "http://127.0.0.1:5501",
        "http://localhost:5501",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==========================================
# DATABASE INITIALIZATION
# ==========================================

@app.on_event("startup")
def startup_event():
    init_db()


# ==========================================
# ROUTES
# ==========================================

app.include_router(trip_router)
app.include_router(auth_router)


# ==========================================
# HOME ROUTE
# ==========================================

@app.get("/")
def home():
    return {
        "message": "Welcome to TripMeta AI",
        "status": "success"
    }


# ==========================================
# HEALTH CHECK
# ==========================================

@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "TripMeta AI",
        "api_port": 8010
    }
