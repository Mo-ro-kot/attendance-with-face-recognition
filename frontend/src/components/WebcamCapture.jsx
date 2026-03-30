import { useRef, useState, useEffect } from 'react';

export default function WebcamCapture({ onCapture, mode = 'capture' }) {
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const [isStreaming, setIsStreaming] = useState(false);
    const [error, setError] = useState(null);
    const [facingMode, setFacingMode] = useState('user'); // 'user' = front, 'environment' = back
    const intervalRef = useRef(null);
    const frameCounterRef = useRef(0); // Frame skipping counter

    useEffect(() => {
        startCamera();
        return () => {
            stopCamera();
            if (intervalRef.current) clearInterval(intervalRef.current);
        };
    }, [mode, facingMode]);

    const startCamera = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    width: { ideal: 640 },
                    height: { ideal: 480 },
                    facingMode: facingMode,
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
            }, 'image/jpeg', 0.98);
        });
    };

    const captureFrameContinuously = () => {
        if (intervalRef.current) clearInterval(intervalRef.current);
        frameCounterRef.current = 0; // Reset counter

        intervalRef.current = setInterval(() => {
            if (videoRef.current && videoRef.current.srcObject?.active) {
                frameCounterRef.current++;
                // Only detect every 3 frames (skip 2 frames between detections)
                if (frameCounterRef.current % 3 === 1) {
                    console.log(`🎯 Detecting face (frame ${frameCounterRef.current})...`);
                    captureFrame();
                } else {
                    console.log(`⏭️ Skipping frame ${frameCounterRef.current}`);
                }
            }
        }, 333); // ~3 frames/sec = ~1s per detection cycle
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

            <div className="flex gap-2 p-3 bg-gray-100">
                <button
                    onClick={() => setFacingMode('user')}
                    className={`flex-1 py-2 px-3 rounded font-semibold transition ${facingMode === 'user'
                        ? 'bg-primary text-white'
                        : 'bg-white border border-gray-300 text-primary'
                        }`}
                >
                    📱 Front Camera
                </button>
                <button
                    onClick={() => setFacingMode('environment')}
                    className={`flex-1 py-2 px-3 rounded font-semibold transition ${facingMode === 'environment'
                        ? 'bg-primary text-white'
                        : 'bg-white border border-gray-300 text-primary'
                        }`}
                >
                    📷 Back Camera
                </button>
            </div>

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
