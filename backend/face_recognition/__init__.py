import insightface
from config import FACE_DETECTION_MODEL, EMBEDDING_MODEL

# Global InsightFace instance
_face_analysis = None

def get_face_analysis():
    """Get or initialize InsightFace model (lazy loading on first request)"""
    global _face_analysis
    if _face_analysis is None:
        print("[INFO] Initializing InsightFace with ArcFace model (first request)...")
        try:
            _face_analysis = insightface.app.FaceAnalysis(
                name=FACE_DETECTION_MODEL,
                providers=['CUDAExecutionProvider', 'CPUExecutionProvider']
            )
            _face_analysis.prepare(ctx_id=-1, det_size=(640, 640))
            print("[INFO] InsightFace model loaded!")
        except Exception as e:
            print(f"[ERROR] Failed to load InsightFace: {e}")
            raise
    return _face_analysis
