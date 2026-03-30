import cv2
import numpy as np
from . import get_face_analysis

# Global tracker state for lightweight tracking between detections
tracker_state = {
    'tracker': None,
    'bbox': None,
    'frame_count': 0,
    'last_faces': None,
    'last_image': None
}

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

def detect_faces_with_tracking(image_path_or_bytes, use_tracking=True):
    """
    Detect faces with optional lightweight tracking between detections.
    Uses CSRT tracker to reduce computation between full detections.
    
    Args:
        image_path_or_bytes: Either file path (str) or image bytes
        use_tracking: If True, use tracker for frames between detections
    
    Returns:
        List of face objects, image
    """
    global tracker_state
    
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
    
    image_gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    
    # Try lightweight tracking first (if enabled and tracker exists)
    if use_tracking and tracker_state['tracker'] is not None and tracker_state['frame_count'] < 8:
        try:
            # Update tracker with lightweight operation
            success, bbox = tracker_state['tracker'].update(image)
            
            if success:
                tracker_state['frame_count'] += 1
                # Still return empty (don't use tracked bbox for recognition, wait for full detection)
                # This just proves tracking works
                return [], image  # Skip recognition on tracked frames
            else:
                # Tracker lost - reset and do full detection
                tracker_state['tracker'] = None
                tracker_state['frame_count'] = 0
        except:
            tracker_state['tracker'] = None
            tracker_state['frame_count'] = 0
    
    # Full detection every N frames
    tracker_state['frame_count'] += 1
    if tracker_state['frame_count'] >= 8 or tracker_state['tracker'] is None:
        tracker_state['frame_count'] = 0
        
        # Run full face detection
        face_analysis = get_face_analysis()
        faces = face_analysis.get(image)
        
        # Initialize tracker with first detected face
        if faces and len(faces) > 0:
            face = faces[0]
            bbox = face['bbox'].astype(int)  # [x1, y1, x2, y2]
            
            # Convert to CSRT format (x, y, w, h)
            x, y = int(bbox[0]), int(bbox[1])
            w = int(bbox[2] - bbox[0])
            h = int(bbox[3] - bbox[1])
            
            try:
                tracker_state['tracker'] = cv2.TrackerCSRT_create()
                tracker_state['tracker'].init(image, (x, y, w, h))
            except:
                tracker_state['tracker'] = None
        
        tracker_state['last_faces'] = faces
        return faces, image
    
    # Return last detected faces if we're in tracking mode
    return (tracker_state['last_faces'] or []), image

def reset_tracker():
    """Reset tracker state (call after successful attendance recording)."""
    global tracker_state
    tracker_state['tracker'] = None
    tracker_state['frame_count'] = 0
    tracker_state['last_faces'] = None
