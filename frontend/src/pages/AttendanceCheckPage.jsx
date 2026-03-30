import { useState, useEffect } from 'react';
import { classAPI } from '../services/api';
import LiveAttendanceCapture from '../components/LiveAttendanceCapture';

export default function AttendanceCheckPage() {
    const [classes, setClasses] = useState([]);
    const [selectedClassId, setSelectedClassId] = useState('');
    const [attendanceLog, setAttendanceLog] = useState([]);

    useEffect(() => {
        fetchClasses();
    }, []);

    const fetchClasses = async () => {
        try {
            const response = await classAPI.listClasses();
            setClasses(response.data);
        } catch (error) {
            console.error('Error fetching classes:', error);
        }
    };

    const handleAttendanceMarked = (attendanceData) => {
        // Add to log
        setAttendanceLog([
            {
                name: attendanceData.student_name,
                status: attendanceData.status,
                time: attendanceData.time,
                confidence: attendanceData.confidence
            },
            ...attendanceLog
        ]);
    };

    return (
        <div>
            <section className="panel">
                <h2>📊 Live Attendance</h2>
                <p>Face recognition marks attendance automatically</p>
            </section>

            <section className="panel">
                <h3>Select Class</h3>
                <div className="form-grid">
                    <div>
                        <label>Class Name</label>
                        <select
                            value={selectedClassId}
                            onChange={(e) => {
                                setSelectedClassId(e.target.value);
                                setAttendanceLog([]);
                            }}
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
                        <h3>Live Recognition</h3>
                        <p style={{ color: '#507083', marginBottom: '1rem' }}>
                            The camera automatically detects faces and marks attendance. Students are recognized and their status (Present/Late/Absent) is determined by the class schedule.
                        </p>
                        <LiveAttendanceCapture
                            classId={Number(selectedClassId)}
                            onAttendanceMarked={handleAttendanceMarked}
                        />
                    </section>

                    {attendanceLog.length > 0 && (
                        <section className="panel">
                            <h3>Attendance Log ({attendanceLog.length})</h3>
                            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                <thead>
                                    <tr style={{ background: '#f5f5f5', borderBottom: '2px solid #ddd' }}>
                                        <th style={{ padding: '0.8rem', textAlign: 'left' }}>Name</th>
                                        <th style={{ padding: '0.8rem', textAlign: 'left' }}>Status</th>
                                        <th style={{ padding: '0.8rem', textAlign: 'left' }}>Confidence</th>
                                        <th style={{ padding: '0.8rem', textAlign: 'left' }}>Time</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {attendanceLog.map((record, idx) => (
                                        <tr key={idx} style={{ borderBottom: '1px solid #eee' }}>
                                            <td style={{ padding: '0.8rem' }}>{record.name}</td>
                                            <td style={{ padding: '0.8rem' }}>
                                                <span style={{
                                                    padding: '0.3rem 0.6rem',
                                                    borderRadius: '3px',
                                                    background: record.status === 'present' ? '#c8e6c9' : record.status === 'late' ? '#fff9c4' : '#ffcccc',
                                                    color: record.status === 'present' ? '#2e7d32' : record.status === 'late' ? '#f57f17' : '#c62828',
                                                    fontWeight: 'bold'
                                                }}>
                                                    {record.status.toUpperCase()}
                                                </span>
                                            </td>
                                            <td style={{ padding: '0.8rem' }}>{(record.confidence * 100).toFixed(1)}%</td>
                                            <td style={{ padding: '0.8rem', fontSize: '0.9rem' }}>{record.time}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </section>
                    )}

                    <section className="panel" style={{ background: '#f0f5ff' }}>
                        <h3 style={{ color: '#1976a2' }}>📋 How it works</h3>
                        <ul style={{ lineHeight: '1.8', marginLeft: '1rem' }}>
                            <li>Select the class for attendance</li>
                            <li>Click "Start Live Attendance" to open camera</li>
                            <li>The system automatically captures frames every 2 seconds</li>
                            <li>Recognized students are marked with their attendance status</li>
                            <li>Status is determined by class schedule:
                                <ul style={{ marginTop: '0.5rem' }}>
                                    <li>✅ <strong>Present</strong>: Within grace period</li>
                                    <li>⏱️ <strong>Late</strong>: After grace period but within late period</li>
                                    <li>❌ <strong>Absent</strong>: After late period</li>
                                </ul>
                            </li>
                        </ul>
                    </section>
                </>
            )}
        </div>
    );
}
