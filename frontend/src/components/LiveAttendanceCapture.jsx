import { useRef, useEffect, useState } from 'react';

export default function LiveAttendanceCapture({ classId, onAttendanceMarked }) {
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const drawCanvasRef = useRef(null);
    const [isCameraOpen, setIsCameraOpen] = useState(false);
    const [isWebcamReady, setIsWebcamReady] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [detectedName, setDetectedName] = useState('');
    const [facingMode, setFacingMode] = useState('user'); // 'user' = front, 'environment' = back
    const captureIntervalRef = useRef(null);
    const drawTimeoutRef = useRef(null);

    useEffect(() => {
        if (!isCameraOpen) return;

        const startWebcam = async () => {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({
                    video: {
                        width: { ideal: 640 },
                        height: { ideal: 480 },
                        facingMode: facingMode  // Use selected camera (front or back)
                    },
                    audio: false
                });
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                    setIsWebcamReady(true);

                    videoRef.current.onloadedmetadata = () => {
                        if (drawCanvasRef.current) {
                            drawCanvasRef.current.width = videoRef.current.videoWidth;
                            drawCanvasRef.current.height = videoRef.current.videoHeight;
                        }
                    };
                }
            } catch (error) {
                console.error('Error accessing webcam:', error);
            }
        };

        startWebcam();

        return () => {
            if (videoRef.current && videoRef.current.srcObject) {
                videoRef.current.srcObject.getTracks().forEach(track => track.stop());
            }
        };
    }, [isCameraOpen, facingMode]);

    useEffect(() => {
        if (!isWebcamReady || !isCameraOpen || isProcessing) return;

        captureIntervalRef.current = setInterval(() => {
            captureAndProcess();
        }, 1000);

        return () => {
            if (captureIntervalRef.current) clearInterval(captureIntervalRef.current);
        };
    }, [isWebcamReady, isCameraOpen, isProcessing]);

    const drawNameBox = (name, status, bbox, duration = 2000) => {
        if (!drawCanvasRef.current || !bbox || bbox.length !== 4) return;

        const canvas = drawCanvasRef.current;
        const video = videoRef.current;

        // Sync canvas internal resolution to video's actual rendered display size
        const displayWidth = video.clientWidth;
        const displayHeight = video.clientHeight;
        canvas.width = displayWidth;
        canvas.height = displayHeight;

        const ctx = canvas.getContext('2d');

        // Scale bbox from video pixel space to canvas display space
        const scaleX = displayWidth / video.videoWidth;
        const scaleY = displayHeight / video.videoHeight;

        const [x1, y1, x2, y2] = bbox;
        const sx1 = x1 * scaleX;
        const sy1 = y1 * scaleY;
        const sw = (x2 - x1) * scaleX;
        const sh = (y2 - y1) * scaleY;

        const color =
            status === 'present' ? '#4caf50' :
                status === 'late' ? '#ff9800' :
                    status === 'checked' ? '#2196f3' : '#f44336';

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Box around face
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.strokeRect(sx1, sy1, sw, sh);

        // Name label background + text above the box
        const label = name;
        ctx.font = 'bold 16px Arial';
        const textWidth = ctx.measureText(label).width;
        const padding = 6;
        const labelHeight = 24;
        const labelX = sx1;
        const labelY = Math.max(sy1 - labelHeight - 6, 4);  // Clamp so it doesn't go above video

        // Background pill behind name
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.roundRect(labelX, labelY, textWidth + padding * 2, labelHeight, 4);
        ctx.fill();

        // Name text
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, labelX + padding, labelY + labelHeight / 2);

        if (drawTimeoutRef.current) clearTimeout(drawTimeoutRef.current);
        drawTimeoutRef.current = setTimeout(() => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
        }, duration);
    };

    const captureAndProcess = async () => {
        if (!videoRef.current || !canvasRef.current || isProcessing) return;

        const video = videoRef.current;
        const canvas = canvasRef.current;
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        canvas.getContext('2d').drawImage(video, 0, 0);

        canvas.toBlob(async (blob) => {
            setIsProcessing(true);
            try {
                const formData = new FormData();
                formData.append('file', blob, 'frame.jpg');
                formData.append('class_id', classId);

                const response = await fetch('/api/recognize/attendance', {
                    method: 'POST',
                    body: formData
                });

                const data = await response.json();

                if (response.ok) {
                    drawNameBox(data.student_name, data.status, data.face_bbox, 1500);
                    setDetectedName(data.student_name);
                    if (onAttendanceMarked) onAttendanceMarked(data);
                    setTimeout(() => setDetectedName(''), 1500);

                } else if (response.status === 409) {
                    const detail = data.detail || '';
                    const match = detail.match(/(\w+)\s+already/i);
                    const studentName = match ? match[1] : 'Unknown';
                    const statusMatch = detail.match(/(PRESENT|LATE|ABSENT)$/i);
                    const status = statusMatch ? statusMatch[1].toLowerCase() : 'present';

                    // For 409, no bbox — show a fixed banner at top center
                    if (drawCanvasRef.current) {
                        const canvas = drawCanvasRef.current;
                        const ctx = canvas.getContext('2d');
                        ctx.clearRect(0, 0, canvas.width, canvas.height);

                        const label = `${studentName} already marked`;
                        ctx.font = 'bold 16px Arial';
                        const textWidth = ctx.measureText(label).width;
                        const padding = 10;
                        const lx = (canvas.width - textWidth - padding * 2) / 2;
                        const ly = 16;

                        ctx.fillStyle = '#2196f3';
                        ctx.beginPath();
                        ctx.roundRect(lx, ly, textWidth + padding * 2, 28, 4);
                        ctx.fill();

                        ctx.fillStyle = '#fff';
                        ctx.textAlign = 'left';
                        ctx.textBaseline = 'middle';
                        ctx.fillText(label, lx + padding, ly + 14);

                        if (drawTimeoutRef.current) clearTimeout(drawTimeoutRef.current);
                        drawTimeoutRef.current = setTimeout(() => {
                            ctx.clearRect(0, 0, canvas.width, canvas.height);
                        }, 1500);
                    }

                    setDetectedName(studentName);
                    setTimeout(() => setDetectedName(''), 1500);
                } else {
                    if (drawCanvasRef.current) {
                        const ctx = drawCanvasRef.current.getContext('2d');
                        ctx.clearRect(0, 0, drawCanvasRef.current.width, drawCanvasRef.current.height);
                    }
                }
            } catch (error) {
                console.error('Error:', error);
            } finally {
                setIsProcessing(false);
            }
        }, 'image/jpeg', 0.85);
    };

    const closeCamera = () => {
        if (captureIntervalRef.current) clearInterval(captureIntervalRef.current);
        if (drawTimeoutRef.current) clearTimeout(drawTimeoutRef.current);
        setIsCameraOpen(false);
        setIsWebcamReady(false);
        setDetectedName('');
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
                    📷 Start Live Attendance
                </button>
            ) : (
                <div style={{ position: 'relative', display: 'inline-block', marginBottom: '1rem' }}>
                    <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        style={{
                            width: '100%',
                            maxWidth: '640px',
                            borderRadius: '4px',
                            border: '3px solid #1976a2',
                            display: 'block'
                        }}
                    />

                    {/* Overlay canvas — must match video size exactly */}
                    <canvas
                        ref={drawCanvasRef}
                        style={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            width: '100%',       // ← key: CSS scales to match video
                            height: '100%',      // ← key: CSS scales to match video
                            borderRadius: '4px',
                            pointerEvents: 'none'
                        }}
                    />

                    <button
                        onClick={closeCamera}
                        style={{
                            marginTop: '1rem',
                            marginRight: '0.5rem',
                            padding: '0.8rem 1.5rem',
                            fontSize: '1rem',
                            background: '#f44336',
                            color: 'white',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: 'pointer'
                        }}
                    >
                        ✕ Close Camera
                    </button>

                    <button
                        onClick={() => setFacingMode(facingMode === 'user' ? 'environment' : 'user')}
                        style={{
                            marginTop: '1rem',
                            padding: '0.8rem 1.5rem',
                            fontSize: '1rem',
                            background: '#4caf50',
                            color: 'white',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: 'pointer'
                        }}
                    >
                        🔄 {facingMode === 'user' ? 'Switch to Back' : 'Switch to Front'}
                    </button>
                </div>
            )}
            <canvas ref={canvasRef} style={{ display: 'none' }} />
        </div>
    );
}