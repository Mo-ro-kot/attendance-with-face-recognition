from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from contextlib import asynccontextmanager
import os

# Import routes
from routes import recognition, classes, schedules, students, reports
from database import get_db
from face_recognition.matcher import init_embedding_cache

# Startup event
@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    print("[INFO] Application starting...")
    print("[INFO] InsightFace will load on first request...")
    
    # Initialize embedding cache for fast recognition
    try:
        db = get_db()
        init_embedding_cache(db)
    except Exception as e:
        print(f"[WARNING] Failed to initialize embedding cache: {e}")
    
    yield
    # Shutdown
    print("[INFO] Application shutting down...")

# Create FastAPI app
app = FastAPI(
    title="Face Recognition API",
    description="Real-time face recognition for attendance & identification",
    version="1.0.0",
    lifespan=lifespan
)

# Add CORS middleware (allow requests from React frontend)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all origins (safe for ngrok + mobile)
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routes
app.include_router(recognition.router)
app.include_router(classes.router)
app.include_router(schedules.router)
app.include_router(students.router)
app.include_router(reports.router)

# Root endpoint - API health check
@app.get("/api/health")
async def health():
    return {"status": "healthy"}

# Debug endpoint
@app.get("/api/debug")
async def debug():
    return {
        "message": "API is working",
        "timestamp": "check server logs"
    }

# Mount static files from React build
frontend_dist = os.path.join(os.path.dirname(__file__), "..", "frontend", "dist")
if os.path.exists(frontend_dist):
    app.mount("/", StaticFiles(directory=frontend_dist, html=True), name="frontend")
else:
    print("[WARNING] Frontend dist folder not found. Frontend will not be served.")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
