import numpy as np

def extract_embedding(face):
    """
    Extract 512-dim ArcFace embedding from face object.
    
    Args:
        face: Face object (from face_detector.get())
    
    Returns:
        512-dim numpy array (normalized)
    """
    # InsightFace FaceAnalysis already extracts embeddings
    embedding = face.embedding
    
    # Normalize to unit vector (L2 norm = 1)
    embedding = embedding / np.linalg.norm(embedding)
    
    return embedding

def extract_embeddings_from_image(image, faces):
    """
    Extract embeddings from all detected faces.
    
    Args:
        image: Input image
        faces: List of face objects
    
    Returns:
        List of embeddings (512-dim arrays)
    """
    embeddings = []
    for face in faces:
        embedding = extract_embedding(face)
        embeddings.append(embedding)
    
    return embeddings
