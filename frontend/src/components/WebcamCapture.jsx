import { useRef, useEffect, useState } from 'react';

export default function WebcamCapture({ onCapture, mode = 'capture' }) {
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const [isWebcamReady, setIsWebcamReady] = useState(false);
    const [isCameraOpen, setIsCameraOpen] = useState(false);

    useEffect(() => {
        if (!isCameraOpen) return;

        const startWebcam = async () => {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({
                    video: { width: { ideal: 640 }, height: { ideal: 480 } },
                    audio: false
                });
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                    setIsWebcamReady(true);
                }
            } catch (error) {
                console.error('Error accessing webcam:', error);
                alert('Unable to access webcam. Please check permissions.');
            }
        };

        startWebcam();

        return () => {
            if (videoRef.current && videoRef.current.srcObject) {
                videoRef.current.srcObject.getTracks().forEach(track => track.stop());
            }
        };
    }, [isCameraOpen]);

    const captureImage = () => {
        if (!videoRef.current || !canvasRef.current) return;

        const context = canvasRef.current.getContext('2d');
        canvasRef.current.width = videoRef.current.videoWidth;
        canvasRef.current.height = videoRef.current.videoHeight;
        context.drawImage(videoRef.current, 0, 0);

        canvasRef.current.toBlob(blob => {
            onCapture(blob);
        }, 'image/jpeg', 0.95);
    };

    return (
        <div style={{ textAlign: 'center' }}>
            {!isCameraOpen ? (
                <button
                    onClick={() => setIsCameraOpen(true)}
                    style={{
                        padding: '0.8rem 1.5rem',
                        fontSize: '1rem',
                        background: '#1976a2',
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: 'pointer'
                    }}
                >
                    📷 {mode === 'capture' ? 'Open Camera' : 'Start Recognition'}
                </button>
            ) : (
                <div>
                    <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        style={{
                            width: '100%',
                            maxWidth: '500px',
                            borderRadius: '4px',
                            border: '2px solid #1976a2',
                            marginBottom: '1rem'
                        }}
                    />
                    <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
                        <button
                            onClick={captureImage}
                            disabled={!isWebcamReady}
                            style={{
                                padding: '0.8rem 1.5rem',
                                fontSize: '1rem',
                                background: '#4caf50',
                                color: 'white',
                                border: 'none',
                                borderRadius: '4px',
                                cursor: isWebcamReady ? 'pointer' : 'not-allowed',
                                opacity: isWebcamReady ? 1 : 0.5
                            }}
                        >
                            ✓ Capture
                        </button>
                        <button
                            onClick={() => {
                                setIsCameraOpen(false);
                                setIsWebcamReady(false);
                            }}
                            style={{
                                padding: '0.8rem 1.5rem',
                                fontSize: '1rem',
                                background: '#f44336',
                                color: 'white',
                                border: 'none',
                                borderRadius: '4px',
                                cursor: 'pointer'
                            }}
                        >
                            ✕ Close
                        </button>
                    </div>
                </div>
            )}
            <canvas ref={canvasRef} style={{ display: 'none' }} />
        </div>
    );
}
