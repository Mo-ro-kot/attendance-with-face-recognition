import { useState, useRef } from 'react';
import WebcamCapture from '../components/WebcamCapture';
import { enrollmentAPI } from '../services/api';

export default function EnrollmentPage() {
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        phone: '',
    });
    const [capturedImage, setCapturedImage] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [message, setMessage] = useState('');
    const fileInputRef = useRef(null);

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    const handleCapture = (blob) => {
        setCapturedImage(blob);
        setMessage('Image captured! Ready to enroll.');
    };

    const handleFileSelect = (e) => {
        const file = e.target.files[0];
        if (file) {
            setCapturedImage(file);
            setMessage('Image selected! Ready to enroll.');
        }
    };

    const handleEnroll = async (e) => {
        e.preventDefault();

        if (!formData.name) {
            setMessage('❌ Please enter your name');
            return;
        }

        if (!capturedImage) {
            setMessage('❌ Please capture or upload an image');
            return;
        }

        setIsLoading(true);
        setMessage('');

        try {
            const formDataToSend = new FormData();
            formDataToSend.append('name', formData.name);
            formDataToSend.append('email', formData.email);
            formDataToSend.append('phone', formData.phone);
            formDataToSend.append('image_file', capturedImage);

            const response = await enrollmentAPI.enrollUser(formDataToSend);

            setMessage(`✅ Enrollment successful! User ID: ${response.data.id}`);
            setFormData({ name: '', email: '', phone: '' });
            setCapturedImage(null);
        } catch (error) {
            setMessage(`❌ Enrollment failed: ${error.response?.data?.detail || error.message}`);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="page">
            <h1 className="page-title">👤 User Enrollment</h1>
            <p className="page-subtitle">Register a new user with face recognition</p>

            <div className="grid md:grid-cols-2 gap-8">
                <div className="bg-white p-8 rounded-lg shadow-md">
                    <form onSubmit={handleEnroll} className="bg-transparent p-0 shadow-none space-y-4">
                        <div className="form-group">
                            <label htmlFor="name" className="form-label">Full Name *</label>
                            <input
                                id="name"
                                type="text"
                                name="name"
                                value={formData.name}
                                onChange={handleInputChange}
                                placeholder="Enter your full name"
                                className="form-input"
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="email" className="form-label">Email</label>
                            <input
                                id="email"
                                type="email"
                                name="email"
                                value={formData.email}
                                onChange={handleInputChange}
                                placeholder="Enter your email (optional)"
                                className="form-input"
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="phone" className="form-label">Phone</label>
                            <input
                                id="phone"
                                type="tel"
                                name="phone"
                                value={formData.phone}
                                onChange={handleInputChange}
                                placeholder="Enter your phone (optional)"
                                className="form-input"
                            />
                        </div>

                        <button
                            type="submit"
                            className={`btn btn-primary w-full ${isLoading ? 'opacity-70' : ''}`}
                            disabled={isLoading}
                        >
                            {isLoading ? 'Enrolling...' : '✅ Complete Enrollment'}
                        </button>
                    </form>

                    <div className="divider">OR</div>

                    <div className="text-center mt-4">
                        <label htmlFor="file-input" className="btn btn-secondary cursor-pointer inline-block">
                            📁 Upload Image
                        </label>
                        <input
                            id="file-input"
                            type="file"
                            ref={fileInputRef}
                            onChange={handleFileSelect}
                            accept="image/*"
                            className="hidden"
                        />
                    </div>

                    {message && (
                        <div className={`message mt-4 ${message.startsWith('✅') ? 'message-success' : 'message-error'}`}>
                            {message}
                        </div>
                    )}
                </div>

                <div className="flex flex-col gap-4">
                    <h3 className="text-xl font-bold text-primary">Capture Face Image</h3>
                    <WebcamCapture onCapture={handleCapture} mode="capture" />
                    {capturedImage && (
                        <p className="text-center text-success font-semibold">✅ Image ready for enrollment</p>
                    )}
                </div>
            </div>
        </div>
    );
}
