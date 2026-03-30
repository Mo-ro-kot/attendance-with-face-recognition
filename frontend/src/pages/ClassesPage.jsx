import { useState, useEffect } from 'react';
import { classAPI } from '../services/api';

export default function ClassesPage() {
    const [classes, setClasses] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [newClassName, setNewClassName] = useState('');
    const [message, setMessage] = useState('');

    useEffect(() => {
        fetchClasses();
    }, []);

    const fetchClasses = async () => {
        setIsLoading(true);
        try {
            const response = await classAPI.listClasses();
            setClasses(response.data);
        } catch (error) {
            setMessage(`❌ Error fetching classes: ${error.message}`);
        } finally {
            setIsLoading(false);
        }
    };

    const handleAddClass = async (e) => {
        e.preventDefault();

        if (!newClassName.trim()) {
            setMessage('❌ Please enter a class name');
            return;
        }

        setIsLoading(true);
        try {
            await classAPI.createClass(newClassName);
            setMessage('✅ Class created successfully');
            setNewClassName('');
            fetchClasses();
        } catch (error) {
            setMessage(`❌ Error: ${error.response?.data?.detail || error.message}`);
        } finally {
            setIsLoading(false);
        }
    };

    const handleDeleteClass = async (classId) => {
        if (!window.confirm('Are you sure you want to delete this class? All students and records will be deleted.')) {
            return;
        }

        try {
            await classAPI.deleteClass(classId);
            setMessage('✅ Class deleted successfully');
            fetchClasses();
        } catch (error) {
            setMessage(`❌ Error: ${error.response?.data?.detail || error.message}`);
        }
    };

    return (
        <div>
            <section className="panel">
                <h2>Classes (Admin)</h2>
                <p>Manage class groups for attendance tracking</p>
            </section>

            {message && (
                <div className={`flash ${message.startsWith('✅') ? 'success' : 'error'}`}>
                    {message}
                </div>
            )}

            <section className="panel">
                <h3>Add New Class</h3>
                <form onSubmit={handleAddClass} className="inline-form">
                    <label>Class Name</label>
                    <input
                        type="text"
                        value={newClassName}
                        onChange={(e) => setNewClassName(e.target.value)}
                        placeholder="e.g., Class A, M1, Section 1"
                    />
                    <button type="submit" disabled={isLoading} style={{ width: 'auto' }}>
                        {isLoading ? 'Adding...' : '➕ Add Class'}
                    </button>
                </form>
            </section>

            <section className="panel">
                <h3>Classes ({classes.length})</h3>
                {isLoading ? (
                    <p style={{ textAlign: 'center', color: '#507083' }}>Loading classes...</p>
                ) : classes.length === 0 ? (
                    <p style={{ textAlign: 'center', color: '#507083' }}>No classes yet. Create one above.</p>
                ) : (
                    <div className="table-wrap">
                        <table>
                            <thead>
                                <tr>
                                    <th>#</th>
                                    <th>Class Name</th>
                                    <th>Created</th>
                                    <th>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {classes.map((cls, index) => (
                                    <tr key={cls.id}>
                                        <td>{index + 1}</td>
                                        <td>{cls.class_name}</td>
                                        <td>{new Date(cls.created_at).toLocaleDateString()}</td>
                                        <td>
                                            <button
                                                onClick={() => handleDeleteClass(cls.id)}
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
        </div>
    );
}
