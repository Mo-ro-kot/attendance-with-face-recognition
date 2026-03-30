import cv2
import numpy as np
from insightface.utils import face_align

def align_face(image, face):
    """
    Align face to standard pose for better embedding extraction.
    
    Args:
        image: Input image (numpy array)
        face: Face object with landmarks
    
    Returns:
        Aligned face image (112x112)
    """
    # InsightFace already handles alignment in get() function
    # This is a reference function if you need manual alignment
    
    # Get landmarks
    landmarks = face.landmark_2d_106  # 106-point landmarks
    
    # You can also use face's built-in alignment
    aligned = face_align.norm_crop(image, landmark=landmarks, image_size=112)
    
    return aligned
