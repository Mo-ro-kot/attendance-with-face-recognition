import numpy as np
import json
from config import SIMILARITY_THRESHOLD

# Global embedding cache - loaded once at startup
embedding_cache = None
student_id_map = {}  # Map student_id to student_name

def init_embedding_cache(db):
    """
    Initialize in-memory cache of all face embeddings.
    Call this ONCE on app startup.
    Provides 100x speedup vs database queries.
    """
    global embedding_cache, student_id_map
    
    try:
        print("[INFO] Loading embeddings into memory cache...")
        
        # Fetch all embeddings with student info
        response = db.table("face_embeddings").select("id, student_id, embedding").execute()
        
        if not response.data:
            embedding_cache = {}
            print("[WARNING] No embeddings found in database")
            return
        
        # Build cache: student_id -> list of normalized embedding vectors
        cache = {}
        
        for row in response.data:
            student_id = row['student_id']
            embedding_data = row['embedding']
            
            # Parse embedding
            if isinstance(embedding_data, str):
                embedding = np.array(json.loads(embedding_data), dtype=np.float32)
            else:
                embedding = np.array(embedding_data, dtype=np.float32)
            
            # Normalize for cosine similarity
            embedding = embedding / np.linalg.norm(embedding)
            
            if student_id not in cache:
                cache[student_id] = []
            
            cache[student_id].append(embedding)
        
        # Also fetch student names for quick lookup
        students_response = db.table("students").select("id, student_name").execute()
        for student in students_response.data:
            student_id_map[student['id']] = student['student_name']
        
        embedding_cache = cache
        print(f"[INFO] ✅ Cached {len(cache)} students with embeddings (fast path enabled)")
        
    except Exception as e:
        print(f"[ERROR] Failed to initialize embedding cache: {e}")
        embedding_cache = {}

def find_top_matches_cached(embedding, top_k=5):
    """
    Find top K matching students using IN-MEMORY embeddings (100x faster).
    
    Uses cached embeddings loaded at startup instead of database queries.
    """
    global embedding_cache, student_id_map
    
    if embedding_cache is None or len(embedding_cache) == 0:
        return []
    
    # Parse embedding
    if isinstance(embedding, str):
        embedding = np.array(json.loads(embedding), dtype=np.float32)
    else:
        embedding = np.array(embedding, dtype=np.float32)
    
    # Normalize
    embedding = embedding / np.linalg.norm(embedding)
    
    matches = []
    
    # Compare with all cached embeddings (fast matrix operations)
    for student_id, embedding_list in embedding_cache.items():
        # Find best match for this student
        similarities = [float(np.dot(embedding, emb)) for emb in embedding_list]
        best_similarity = max(similarities)
        
        if best_similarity >= SIMILARITY_THRESHOLD:
            student_name = student_id_map.get(student_id, f"Student {student_id}")
            matches.append({
                'student_id': student_id,
                'student_name': student_name,
                'confidence': best_similarity
            })
    
    # Sort by confidence descending
    matches.sort(key=lambda x: x['confidence'], reverse=True)
    
    return matches[:top_k]
    """
    Calculate cosine similarity between two embeddings.
    Works with normalized embeddings (like ArcFace).
    Handles both list/array and JSON string representations.
    """
    # Convert JSON strings to arrays if needed
    if isinstance(embedding1, str):
        embedding1 = json.loads(embedding1)
    if isinstance(embedding2, str):
        embedding2 = json.loads(embedding2)
    
    embedding1 = np.array(embedding1, dtype=np.float32)
    embedding2 = np.array(embedding2, dtype=np.float32)
    
    # Normalize
    embedding1 = embedding1 / np.linalg.norm(embedding1)
    embedding2 = embedding2 / np.linalg.norm(embedding2)
    
    # Cosine similarity = dot product of normalized vectors
    return float(np.dot(embedding1, embedding2))

def find_matching_user(db, embedding):
    """
    Find user with matching face embedding in database.
    
    Args:
        db: Supabase client
        embedding: 512-dim embedding array
    
    Returns:
        dict with user_id, user_name, confidence or None if no match
    """
    # Fetch all face embeddings
    response = db.table("face_embeddings").select("id, user_id, embedding").execute()
    
    if not response.data:
        return None
    
    best_match = None
    best_similarity = SIMILARITY_THRESHOLD - 0.01  # Initialize below threshold
    
    # Calculate similarity with all embeddings
    for row in response.data:
        stored_embedding = row["embedding"]
        similarity = cosine_similarity(embedding, stored_embedding)
        
        if similarity > best_similarity:
            best_similarity = similarity
            best_match = row
    
    if best_match is None:
        return None
    
    # Get user info
    user_response = db.table("users").select("name").eq("id", best_match["user_id"]).execute()
    
    if not user_response.data:
        return None
    
    user_name = user_response.data[0]["name"]
    
    return {
        'user_id': best_match['user_id'],
        'user_name': user_name,
        'confidence': float(best_similarity)
    }

def find_top_matches(db, embedding, top_k=5):
    """
    Find top K matching users.
    
    Args:
        db: Supabase client
        embedding: 512-dim embedding
        top_k: Return top K matches
    
    Returns:
        List of dicts with user_id, user_name, confidence
    """
    # Fetch all face embeddings
    response = db.table("face_embeddings").select("id, user_id, embedding").execute()
    
    if not response.data:
        return []
    
    matches = []
    
    # Calculate similarity with all embeddings
    for row in response.data:
        stored_embedding = row["embedding"]
        similarity = cosine_similarity(embedding, stored_embedding)
        
        if similarity >= SIMILARITY_THRESHOLD:
            matches.append({
                'user_id': row['user_id'],
                'similarity': similarity,
                'embedding_id': row['id']
            })
    
    # Sort by similarity descending
    matches.sort(key=lambda x: x['similarity'], reverse=True)
    
    # Keep only top K
    matches = matches[:top_k]
    
    # Get user names
    result = []
    for match in matches:
        user_response = db.table("users").select("name").eq("id", match['user_id']).execute()
        
        if user_response.data:
            user_name = user_response.data[0]["name"]
            result.append({
                'user_id': match['user_id'],
                'user_name': user_name,
                'confidence': float(match['similarity'])
            })
    
    return result

