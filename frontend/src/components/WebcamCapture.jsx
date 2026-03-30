import { useRef, useState, useEffect } from 'react';

export default function WebcamCapture({ onCapture, mode = 'capture' }) {
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const [isStreaming, setIsStreaming] = useState(false);
    const [error, setError] = useState(null);
    const intervalRef = useRef(null);

    useEffect(() => {
        startCamera();
        return () => {
            stopCamera();
            if (intervalRef.current) clearInterval(intervalRef.current);
        };
    }, [mode]);

    const startCamera = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    width: { ideal: 640 },
                    height: { ideal: 480 },
                    facingMode: 'user',
                },
            });

            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                setIsStreaming(true);
                setError(null);

                // Auto-capture frames for real-time recognition
                if (mode === 'recognition') {
                    captureFrameContinuously();
                }
            }
        } catch (err) {
            setError(`Camera error: ${err.message}`);
            console.error('Error accessing camera:', err);
        }
    };

    const stopCamera = () => {
        if (intervalRef.current) clearInterval(intervalRef.current);
        if (videoRef.current && videoRef.current.srcObject) {
            const tracks = videoRef.current.srcObject.getTracks();
            tracks.forEach((track) => track.stop());
            setIsStreaming(false);
        }
    };

    const captureFrame = () => {
        if (!canvasRef.current || !videoRef.current) return null;

        const canvas = canvasRef.current;
        const video = videoRef.current;
        const ctx = canvas.getContext('2d');

        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.drawImage(video, 0, 0);

        return new Promise((resolve) => {
            canvas.toBlob((blob) => {
                onCapture(blob);
                resolve(blob);
            }, 'image/jpeg', 0.95);
        });
    };

    const captureFrameContinuously = () => {
        if (intervalRef.current) clearInterval(intervalRef.current);

        intervalRef.current = setInterval(() => {
            if (videoRef.current && videoRef.current.srcObject?.active) {
                console.log('Capturing frame...');
                captureFrame();
            }
        }, 1500); // Capture every 1.5s for real-time recognition
    };

    const handleCapture = () => {
        captureFrame();
    };

    return (
        <div className="bg-white rounded-lg overflow-hidden shadow-lg">
            <div className="video-wrapper bg-black">
                <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    className="video-feed"
                />
                <canvas ref={canvasRef} className="hidden-canvas" />
            </div>

            {error && <div className="message message-error">{error}</div>}

            {mode === 'capture' && (
                <button
                    onClick={handleCapture}
                    disabled={!isStreaming}
                    className="w-full py-4 bg-success text-white font-bold text-lg hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition"
                >
                    📸 Capture Image
                </button>
            )}

            {mode === 'recognition' && (
                <p className="text-center text-success bg-green-100 p-4 font-semibold">Real-time recognition active...</p>
            )}
        </div>
    );
}
