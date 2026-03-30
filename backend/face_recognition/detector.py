import cv2
import numpy as np
from . import get_face_analysis

def detect_faces(image_path_or_bytes):
    """
    Detect faces in image using InsightFace. Returns list of face objects with embeddings.
    
    Args:
        image_path_or_bytes: Either file path (str) or image bytes
    
    Returns:
        List of face objects with bbox, landmarks, embedding (512-dim ArcFace)
    """
    # Load image
    if isinstance(image_path_or_bytes, str):
        image = cv2.imread(image_path_or_bytes)
    else:
        import io
        from PIL import Image
        image = cv2.cvtColor(
            np.array(Image.open(io.BytesIO(image_path_or_bytes))),
            cv2.COLOR_RGB2BGR
        )
    
    if image is None:
        raise ValueError("Could not load image")
    
    # Detect faces and extract embeddings (both done by InsightFace)
    face_analysis = get_face_analysis()
    faces = face_analysis.get(image)
    
    return faces, image
