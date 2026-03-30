import { useState, useEffect } from 'react';
import { classAPI, studentAPI } from '../services/api';

export default function StudentsPage() {
    const [classes, setClasses] = useState([]);
    const [selectedClassId, setSelectedClassId] = useState('');
    const [students, setStudents] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [message, setMessage] = useState('');
    const [formData, setFormData] = useState({
        student_id: '',
        student_name: '',
        face_image: null
    });

    useEffect(() => {
        fetchClasses();
    }, []);

    useEffect(() => {
        if (selectedClassId) {
            fetchStudents();
        }
    }, [selectedClassId]);

    const fetchClasses = async () => {
        try {
            const response = await classAPI.listClasses();
            setClasses(response.data);
        } catch (error) {
            setMessage(`❌ Error fetching classes: ${error.message}`);
        }
    };

    const fetchStudents = async () => {
        setIsLoading(true);
        try {
            const response = await studentAPI.listStudents(selectedClassId);
            // Sort students by ID ascending so newest appear at bottom
            const sortedStudents = response.data.sort((a, b) => a.id - b.id);
            setStudents(sortedStudents);
        } catch (error) {
            setMessage(`❌ Error fetching students: ${error.message}`);
        } finally {
            setIsLoading(false);
        }
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            if (!file.type.startsWith('image/')) {
                setMessage('❌ Please select an image file');
                return;
            }
            if (file.size > 5 * 1024 * 1024) {
                setMessage('❌ Image size must be less than 5MB');
                return;
            }
            setFormData(prev => ({
                ...prev,
                face_image: file
            }));
        }
    };

    const handleAddStudent = async (e) => {
        e.preventDefault();

        if (!selectedClassId) {
            setMessage('❌ Please select a class');
            return;
        }

        if (!formData.student_id.trim() || !formData.student_name.trim()) {
            setMessage('❌ Please fill in all fields');
            return;
        }

        if (!formData.face_image) {
            setMessage('❌ Please select a face image');
            return;
        }

        setIsLoading(true);
        try {
            const data = new FormData();
            data.append('student_id', formData.student_id);
            data.append('student_name', formData.student_name);
            data.append('class_id', selectedClassId);
            data.append('face_image', formData.face_image);

            await studentAPI.createStudent(data);
            setMessage('✅ Student added successfully');
            setFormData({ student_id: '', student_name: '', face_image: null });
            document.querySelector('input[type="file"]').value = '';
            fetchStudents();
        } catch (error) {
            setMessage(`❌ Error: ${error.response?.data?.detail || error.message}`);
        } finally {
            setIsLoading(false);
        }
    };

    const handleDeleteStudent = async (studentId) => {
        if (!window.confirm('Are you sure you want to delete this student?')) {
            return;
        }

        try {
            await studentAPI.deleteStudent(studentId);
            setMessage('✅ Student deleted successfully');
            fetchStudents();
        } catch (error) {
            setMessage(`❌ Error: ${error.response?.data?.detail || error.message}`);
        }
    };

    return (
        <div>
            <section className="panel">
                <h2>Student Management (Admin)</h2>
                <p>Manage students and their face images for recognition</p>
            </section>

            {message && (
                <div className={`flash ${message.startsWith('✅') ? 'success' : 'error'}`}>
                    {message}
                </div>
            )}

            <section className="panel">
                <h3>Select Class</h3>
                <div className="form-grid">
                    <div>
                        <label>Class Name</label>
                        <select
                            value={selectedClassId}
                            onChange={(e) => setSelectedClassId(e.target.value)}
                            disabled={isLoading}
                        >
                            <option value="">-- Select a class --</option>
                            {classes.map(cls => (
                                <option key={cls.id} value={cls.id}>
                                    {cls.class_name}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
            </section>

            {selectedClassId && (
                <>
                    <section className="panel">
                        <h3>Add New Student</h3>
                        <form onSubmit={handleAddStudent}>
                            <div className="form-grid">
                                <div>
                                    <label>Student ID / Roll Number</label>
                                    <input
                                        type="text"
                                        name="student_id"
                                        value={formData.student_id}
                                        onChange={handleInputChange}
                                        placeholder="e.g., 001, A-001, R001"
                                    />
                                </div>
                                <div>
                                    <label>Student Name</label>
                                    <input
                                        type="text"
                                        name="student_name"
                                        value={formData.student_name}
                                        onChange={handleInputChange}
                                        placeholder="e.g., John Doe"
                                    />
                                </div>
                            </div>
                            <div className="form-grid">
                                <div>
                                    <label>Face Image (JPG/PNG, max 5MB)</label>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={handleFileChange}
                                    />
                                    {formData.face_image && (
                                        <small style={{ color: '#1976a2' }}>
                                            ✓ Selected: {formData.face_image.name}
                                        </small>
                                    )}
                                </div>
                            </div>
                            <button type="submit" disabled={isLoading}>
                                {isLoading ? 'Adding...' : '➕ Add Student'}
                            </button>
                        </form>
                    </section>

                    <section className="panel">
                        <h3>Students ({students.length})</h3>
                        {isLoading ? (
                            <p style={{ textAlign: 'center', color: '#507083' }}>Loading students...</p>
                        ) : students.length === 0 ? (
                            <p style={{ textAlign: 'center', color: '#507083' }}>No students in this class yet. Add one above.</p>
                        ) : (
                            <div className="table-wrap">
                                <table>
                                    <thead>
                                        <tr>
                                            <th>#</th>
                                            <th>Roll No.</th>
                                            <th>Name</th>
                                            <th>Face Image</th>
                                            <th>Added</th>
                                            <th>Action</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {students.map((student, index) => (
                                            <tr key={student.id}>
                                                <td>{index + 1}</td>
                                                <td>{student.student_id}</td>
                                                <td>{student.student_name}</td>
                                                <td>
                                                    {student.face_image ? (
                                                        <a
                                                            href={student.face_image}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            style={{ color: '#1976a2', textDecoration: 'underline' }}
                                                        >
                                                            📷 View
                                                        </a>
                                                    ) : (
                                                        <span style={{ color: '#999' }}>None</span>
                                                    )}
                                                </td>
                                                <td>{student.enrolled_date ? new Date(student.enrolled_date).toLocaleDateString() : 'N/A'}</td>
                                                <td>
                                                    <button
                                                        onClick={() => handleDeleteStudent(student.id)}
                                                        style={{
                                                            padding: '0.4rem 0.6rem',
                                                            fontSize: '0.8rem',
                                                            width: 'auto',
                                                            background: '#b73a3a'
                                                        }}
                                                    >
                                                        🗑️ Delete
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>
                </>
            )}
        </div>
    );
}
