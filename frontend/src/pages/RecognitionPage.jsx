import { useState, useRef } from 'react';
import WebcamCapture from '../components/WebcamCapture';
import MatchResults from '../components/MatchResults';
import { recognitionAPI, attendanceAPI } from '../services/api';

export default function RecognitionPage() {
    const [recognitionResults, setRecognitionResults] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [message, setMessage] = useState('');
    const [mode, setMode] = useState('realtime'); // 'realtime' or 'upload'
    const fileInputRef = useRef(null);
    const isProcessingRef = useRef(false); // Prevent concurrent requests

    const processImage = async (blob) => {
        // Skip if already processing (prevent concurrent requests)
        if (isProcessingRef.current) {
            console.log('Already processing, skipping frame');
            return;
        }

        isProcessingRef.current = true;
        setIsLoading(true);
        setMessage('🔄 Recognizing...');
        console.log('Starting recognition, blob size:', blob.size);

        try {
            const file = new File([blob], 'frame.jpg', { type: 'image/jpeg' });
            console.log('Sending frame to API...');
            const response = await recognitionAPI.recognizeFrame(file);
            console.log('API Response:', response.data);

            setRecognitionResults(response.data);

            if (response.data.matches.length > 0) {
                // Auto-log attendance for the best match
                const bestMatch = response.data.matches[0];
                await attendanceAPI.logAttendance(
                    bestMatch.user_id,
                    bestMatch.confidence,
                    null
                );
                setMessage(`✅ Recognized: ${bestMatch.user_name} (${(bestMatch.confidence * 100).toFixed(1)}%)`);
            } else {
                setMessage('⚠️ No matches found');
            }
        } catch (error) {
            setMessage(`❌ Error: ${error.response?.data?.detail || error.message}`);
            console.error('Recognition error:', error);
        } finally {
            setIsLoading(false);
            isProcessingRef.current = false;
        }
    };

    const handleFileSelect = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        setIsLoading(true);
        setMessage('Processing image...');

        try {
            const response = await recognitionAPI.recognizeImage(file);
            setRecognitionResults(response.data);

            if (response.data.matches.length > 0) {
                setMessage(`✅ Found ${response.data.matches.length} match(es)`);
            } else {
                setMessage('⚠️ No matches found');
            }
        } catch (error) {
            setMessage(`❌ Error: ${error.response?.data?.detail || error.message}`);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="page">
            <h1 className="page-title">🔍 Face Recognition</h1>
            <p className="page-subtitle">Identify faces in real-time or from images</p>

            <div className="flex gap-4 mb-8">
                <button
                    onClick={() => setMode('realtime')}
                    className={`flex-1 py-3 px-4 rounded-lg font-semibold transition ${mode === 'realtime'
                        ? 'bg-secondary text-white'
                        : 'bg-white border-2 border-gray-300 text-primary hover:border-secondary'
                        }`}
                >
                    📹 Real-time Recognition
                </button>
                <button
                    onClick={() => setMode('upload')}
                    className={`flex-1 py-3 px-4 rounded-lg font-semibold transition ${mode === 'upload'
                        ? 'bg-secondary text-white'
                        : 'bg-white border-2 border-gray-300 text-primary hover:border-secondary'
                        }`}
                >
                    📁 Upload Image
                </button>
            </div>

            <div className="flex flex-col gap-8">
                {mode === 'realtime' ? (
                    <div>
                        <WebcamCapture onCapture={processImage} mode="recognition" />
                    </div>
                ) : (
                    <div className="bg-white rounded-lg p-12 shadow-md text-center">
                        <label htmlFor="file-input" className="btn btn-primary btn-large cursor-pointer inline-block">
                            📁 Choose Image
                        </label>
                        <input
                            id="file-input"
                            type="file"
                            ref={fileInputRef}
                            onChange={handleFileSelect}
                            accept="image/*"
                            className="hidden"
                        />
                        <p className="text-gray-600 mt-4">Select an image to recognize faces</p>
                    </div>
                )}

                {message && (
                    <div className={`message ${message.startsWith('✅')
                        ? 'message-success'
                        : message.startsWith('⚠️')
                            ? 'message-warning'
                            : 'message-error'
                        }`}>
                        {message}
                    </div>
                )}

                <MatchResults results={recognitionResults} isLoading={isLoading} />
            </div>
        </div>
    );
}
