import os
from dotenv import load_dotenv

load_dotenv()

# Supabase Configuration
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")

# Face Recognition
SIMILARITY_THRESHOLD = float(os.getenv("SIMILARITY_THRESHOLD", 0.6))
FACE_DETECTION_MODEL = os.getenv("FACE_DETECTION_MODEL", "buffalo_l")
EMBEDDING_MODEL = os.getenv("EMBEDDING_MODEL", "buffalo_l")

# Server
BACKEND_URL = os.getenv("BACKEND_URL", "http://localhost:8000")
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:5173")
UPLOAD_FOLDER = "uploads"
