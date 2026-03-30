from supabase import create_client
from config import SUPABASE_URL, SUPABASE_KEY

# Create Supabase client
supabase = create_client(SUPABASE_URL, SUPABASE_KEY)

# Dependency for FastAPI routes
def get_db():
    """Return Supabase client for database operations"""
    return supabase
